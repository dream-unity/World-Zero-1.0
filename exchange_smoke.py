"""End-to-end transfer and review checks. Use Chromium as for smoke.py."""
import json, os
from functools import partial
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from smoke import Static

def verify(browser,url,width):
    issues=[]
    ctx=browser.new_context(viewport={'width':width,'height':790},permissions=['clipboard-read','clipboard-write'],reduced_motion='reduce')
    p=ctx.new_page()
    p.set_default_timeout(15000)
    p.on('pageerror',lambda e:issues.append(str(e)))
    p.on('request', lambda req:issues.append(req.url) if not req.url.startswith(url) else None)
    p.goto(url+'#converse')
    p.wait_for_selector('[data-copy]')
    def click(sel):
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),sel
        assert p.evaluate('!document.querySelector("dialog[open]") || document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1'),sel
        p.locator(sel).first.click()
    def command(name):
        click('[data-cmd="'+name+'"]:visible')
    def data():
        return p.evaluate("JSON.parse(localStorage.getItem('zw.life.1'))")
    def copy(text):
        p.evaluate('str=>navigator.clipboard.writeText(str)',text)
    def end():
        click('dialog [data-cmd=close]')
    click('[data-copy]')
    p.get_by_text('Copied ✓',exact=True).first.wait_for()
    assert 'zero-world/cards-1' in p.evaluate('navigator.clipboard.readText()')
    command('distil')
    p.fill('#paste','{"format":"zero-world/1","lessons":[]}')
    click('#preview')
    assert 'backup' in p.inner_text('[role=alert]')
    assert data() is None
    cards=p.evaluate("async()=> (await import('./examples.js')).examples")
    cards[0]['title']='Line <img src=x> & test'
    cards[0]['quote']='A line only for this card.'
    block={'format':'zero-world/cards-1','cards':cards}
    reply='Some cards\n```json\n'+json.dumps(block)+'\n```\n[Import into Zero World](https://philosophyofintelligence.life/zero-world-1.0/#distil)'
    copy(reply)
    click('#clipboard')
    p.wait_for_selector('[data-proposal]')
    assert p.locator('[data-proposal]').count()==3
    assert not p.locator('[data-proposal] img').count()
    assert data() is None
    click('[data-proposal="0"] [data-test]')
    click('[data-branch="2"]')
    assert cards[0]['branches'][2]['question'] in p.inner_text('dialog')
    end()
    click('[data-proposal="1"] [data-check]')
    click('[data-proposal="0"] [data-edit]')
    p.fill('[name=title]','My own question')
    click('#save-card')
    click('#add-cards')
    entries=data()['lessons']
    assert len(entries)==2
    first=entries[0]
    assert first['card']['title']=='My own question'
    command('review:'+first['id'])
    click('[data-own]')
    p.fill('[name=answer]','Different from the choices.')
    click('#reveal')
    click('#reveal')
    assert p.inner_text('.study-question')==cards[0]['personal']
    click('#reveal')
    click('[data-challenge]')
    p.fill('[name=counter]','A contradiction')
    click('[data-respond]')
    click('[data-grade=disagree]')
    p.fill('[name=reflection]','I would qualify this.')
    click('#save-return')
    click('[data-debate]')
    prompt=p.input_value('[data-manual]')
    assert 'A contradiction' not in prompt and 'I would qualify this.' in prompt
    assert 'A line only for this card.' not in prompt
    command('revision:'+first['id'])
    proposed={**cards[0],'lesson':'I see this differently now.','title':'Revised'}
    p.set_input_files('input[type=file]',{'name':'Zero-World.json','mimeType':'application/json','buffer':json.dumps(proposed).encode()})
    p.wait_for_selector('[data-proposal]')
    click('#add-cards')
    current=data()['lessons'][0]
    assert len(data()['lessons'])==2 and current['id']==first['id']
    assert current['revisions'][0]['text']==first['text']
    assert 'Different from the choices.' in current['reviews'][0]['answer']
    assert current['text']==proposed['lesson'] and current['phase']==0
    command('lesson:'+first['id'])
    command('exportCard:'+first['id'])
    with p.expect_download() as file:
        click('#download')
    exported=json.loads(file.value.path().read_text())
    assert exported['cards']==[proposed]
    end()
    p.set_input_files('input[type=file]',file.value.path())
    p.wait_for_selector('[data-proposal]')
    assert p.is_disabled('#add-cards')
    click('[data-discard]')
    p.fill('#paste','User: I used to believe it would happen. Now I realise I can choose what I do next.\nAssistant: What changed?')
    click('#drop + aside summary')
    click('#extract-lines')
    click('[data-line]')
    p.wait_for_selector('[data-proposal]')
    click('[data-discard]')
    p.goto(url+'#examples')
    p.wait_for_selector('[data-proposal]')
    assert p.locator('[data-proposal]').count()==3
    click('[data-discard]')
    p.goto(url+'#walk-home')
    p.wait_for_selector('[data-branch]')
    assert p.inner_text('#modal-title')=='The walk home'
    end()
    assert not issues,issues
    assert len(data()['lessons'])==2
    print(width,'OK · prompt, clipboard, review, debate, revision, duplicate, download, file, links',flush=True)
    ctx.close()

if __name__=='__main__':
    root=Path(__file__).resolve().parent
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Static,directory=str(root)))
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
        for width in (320,1280):
            verify(browser,'http://127.0.0.1:%d/zero-world-1.0/'%server.server_port,width)
        browser.close()
    server.shutdown()
