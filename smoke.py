"""Optional end-to-end checks. Run with Python Playwright and a locally installed Chromium."""
import os
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit

class Static(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
    def do_GET(self):
        if not self.path.startswith('/zero-world-1.0/'):
            self.send_error(404)
            return
        self.path=self.path[len('/zero-world-1.0'):]
        super().do_GET()

def checks(b, url, width):
    context=b.new_context(viewport={'width':width,'height':850},has_touch=width<720)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda req:errors.append(req.url) if urlsplit(req.url).hostname!='127.0.0.1' else None)
    page.set_default_timeout(6500)
    page.goto(url)
    page.wait_for_selector('canvas')
    page.evaluate("""async () => {
        const workers=navigator.serviceWorker
        if (workers.controller) return
        await new Promise((resolve, reject)=>{
            const timer=setTimeout(()=>reject(Error('Worker did not activate')),16000)
            workers.addEventListener('controllerchange',()=>{clearTimeout(timer);resolve()}, {once:true})
        })
    }""")
    def data():
        return page.evaluate("JSON.parse(localStorage.getItem('zw.life.1'))")
    def click(sel):
        page.locator(sel).first.click()
    def cmd(name): click('[data-cmd="'+name+'"]:visible')
    def nav(name):
        click('nav a[href="#'+name+'"]:visible')
        page.wait_for_url('**#'+name)
        page.wait_for_timeout(90)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),name
    def modal(name): click('dialog [data-cmd="'+name+'"]')
    def fill(name,value): page.fill('dialog [name="'+name+'"]',value)
    def end():modal('close')
    cmd("review")
    click("#reveal");click("#keep")
    fill("text","Check assumptions before making plans")
    fill("tags","Attention, Trust")
    click("#save")
    l=data()['lessons'][0]
    assert l['tags']==['Attention','Trust']
    modal("review:"+l['id'])
    assert len(page.locator('#kind option').all())==10
    page.select_option('#kind','5')
    fill('answer','An exception')
    click('#reveal');click('[data-grade=Good]')
    assert data()['lessons'][0]['stage']==0
    end()
    nav('wisdom');cmd('lesson:'+l['id']);modal('intent:'+l['id'])
    fill('cue','I make a plan');fill('action','ask first')
    click('#save'); page.wait_for_url('**#generate')
    tid=data()['intentions'][0]['id']
    cmd('plan:'+tid);click('#later')
    assert data()['lessons'][0]['events'][0]['level']==-1
    cmd('plan:'+tid);fill('result','I asked first');click('#record');click('[data-level="5"]');click('#save')
    assert data()['intentions'][0]['done'] and data()['lessons'][0]['level']==5
    nav('return')
    cmd('capture');fill('body','I went to the market. I felt excited. I imagined a new opportunity.');fill('title','A walk <example>')
    page.wait_for_timeout(550)
    page.reload();cmd('capture')
    assert page.input_value('[name=title]')=='A walk <example>'
    click('#next');click('#extract')
    assert 'excited' in page.input_value('[name=felt]')
    click('[data-mode="challenge"]');click('#next');click('[data-tag="Attention"]')
    fill('before','An expectation');fill('formed','More curiosity');fill('next','Take time')
    click('#save');e=data()['experiences'][0]
    assert e['relations'][0]['formed']=='More curiosity'
    click('[data-log]');click('[data-level="4"]');click('#save')
    assert data()['lessons'][0]['sources']==[e['id']]
    nav('architecture')
    page.wait_for_selector('[data-za-select=thread]')
    nav('experiences')
    cmd('event:'+e['id']);modal('from:'+e['id']);click('#save');end()
    assert len(data()['lessons'])==2
    nav('worlds')
    for choice in ['First choice','Second choice']:
        page.fill('#ww-answer',choice);click('[data-forward]')
    click('.ww-root summary');click('.ww-root button[type=submit]')
    assert len(data()['lessons'])==3
    nav('return');cmd('pause');fill('keep','New ideas');fill('release','Pressure');click('#save-reset')
    assert len(data()['resets'])==1
    cmd('settings');click('[data-plain]')
    with page.expect_download() as response: click('[data-storage] button[type=submit], [data-storage] form button, [data-export]')
    backup=response.value.path()
    end()
    cmd('settings');click('[data-erase]');page.fill('dialog input','CLEAR');click('[data-clear]')
    assert len(data()['lessons'])==0
    cmd('settings');click('[data-restore]');page.set_input_files('input[type=file]',backup)
    click('dialog form button');click('[data-confirm]')
    assert len(data()['lessons'])==3
    context.set_offline(True);page.reload();page.wait_for_selector('canvas')
    assert data()['draft'] is None
    nav('wisdom')
    assert len(page.locator('#lessonlist button').all())==3
    assert not errors,errors
    context.close()
    print(f'{width}px OK — practice, journal, map, worlds, intentions, restore and offline reload',flush=True)

if __name__ == '__main__':
    root=Path(__file__).resolve().parent
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Static,directory=str(root)))
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        for width in (390,1366,320):
            checks(browser,'http://127.0.0.1:%d/zero-world-1.0/'%server.server_port,width)
        browser.close()
    server.shutdown()
