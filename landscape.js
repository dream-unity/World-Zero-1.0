// Seeded, resolution-independent lake. No images or fonts need to load before first paint.
export function paintLake(canvas) {

  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    const scale = Math.min(devicePixelRatio || 1, 2.5)
    if (!w || !h || canvas.dataset.size === [w,h,scale].join()) return
    canvas.dataset.size = [w,h,scale].join()
    canvas.width = w*scale; canvas.height=h*scale
    const c=canvas.getContext('2d')
    c.scale(scale,scale)
    let seed=4281
    const rnd=()=> (seed = Math.imul(1664525,seed)+1013904223>>>0)/4294967296
    const mobile=w<690, s=Math.min(mobile?h*.62:h,w*.68)
    const x=w*(mobile?.62:.744), y=h*(mobile?.816:.651), R=s*.182, m=y-R*1.45
    const gradient=(g, colors)=>{colors.forEach(([k,v])=>g.addColorStop(k,v));return g}
    const line=(x,y,u,v,color,t=.7)=>{c.strokeStyle=color;c.lineWidth=t;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
    const circle=(u,v,r,color)=>{c.beginPath();c.arc(u,v,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
    function sky(){
      c.fillStyle=gradient(c.createLinearGradient(0,0,0,y),[[0,'#0d192b'],[.47,'#133048'],[.8,'#286071'],[1,'#8bb4a6']]);c.fillRect(0,0,w,h)
      c.fillStyle=gradient(c.createRadialGradient(x,m,0,x,m,s*.72),[[0,'#e0fde8'],[.27,'#80d4c592'],[.62,'#4e9e9c44'],[1,'#1c536100']]);c.fillRect(0,0,w,y)
      for(let i=0;i<w*h/595;i++){
        const u=rnd()*w,v=rnd()*y,r=rnd()**4*1.2+.16
        c.globalAlpha=rnd()*.76+.21
        circle(u,v,r,'#e2fcf9')
        if (r>1.27){line(u-4,v,u+4,v,'#e6fffc',.55);line(u,v-5,u,v+5,'#e6fffc',.55)}
      }
      c.globalAlpha=1
      for (let j=0;j<3;j++){
        c.lineWidth=.68;c.strokeStyle=['#e9ebc14a','#c7efe642','#ceffed36'][j];c.beginPath()
        const a=[1.4,2.85,3.5][j]*R
        c.arc(x,m,a,0,Math.PI*2);c.stroke()
        const t=[-.9,-2.72,-.37][j]
        circle(x+a*Math.cos(t),m+a*Math.sin(t),j===1?3:2,'#c9e5d8')
      }
      c.save()
      c.shadowColor='#c3fff2aa';c.shadowBlur=scale*20
      circle(x,m,R,gradient(c.createLinearGradient(0,m-R,0,m+R),[[0,'#fffbe1'],[.6,'#c9f1de'],[1,'#98dcca']]))
      c.restore()
      // Shallow cloud banks interrupt the lower edge of the disc.
      for(let i=0;i<90;i++){
        const v=m+R*(rnd()*.85+.34),u=x+(rnd()-.5)*s*1.7
        c.fillStyle=gradient(c.createLinearGradient(u,v,u+R*1.8,v),[[0,'#a7dcca00'],[.5,'#e1f8dc42'],[1,'#caf4d600']])
        c.fillRect(u,v,R*1.8,rnd()*1.35)
      }
    }
    function ridge(i,col,trees) {
      const t = rnd()*30
      const edge = u => {
        const z = (u-x)/s
        const a = Math.min(1,Math.abs(z)*1.32)
        return y+s*(i*.048-.057-a*(.15+.05*i+Math.sin(z*11+t)*.045+Math.sin(z*22+t)*.025+Math.cos(z*51+t)*.012+Math.sin(z*123+t)*.009+Math.sin(z*233+t)*.004+rnd()*.009)+Math.cos(z*12+2*i)*.019)
      }
      c.beginPath();c.moveTo(0,y+s)
      for(let u=0;u<=w+1;u+=1)c.lineTo(u,edge(u))
      c.lineTo(w+2,y+s);c.closePath();c.fillStyle=col;c.fill()
      if (trees) {
        for(let u=0;u<=w;u+=.8+rnd()*2){
          const a=Math.min(1,Math.abs(u-x)/s*1.55)
          const v=edge(u)+2, size=s*(.002+rnd()**2*.026*i)*a*a
          pine(u,v,size,col)
        }
      }
    }
    function pine(u,v,size,col){
      c.fillStyle=col;c.beginPath()
      c.moveTo(u,v-size)
      for(let d of [1,-1]){
        for(let a=1;a<=9;a++){
          c.lineTo(u+size*(rnd()*.045+.013*a)*d,v-size+size*a*.107)
          c.lineTo(u+size*(.007*a)*d,v-size+size*a*.09)
        }
        c.lineTo(u,v);c.lineTo(u,v-size)
      }
      c.fill();c.fillRect(u-size*.023,v-size*.72,size*.046,size*.81)
    }
    sky()
    c.save();c.beginPath();c.rect(0,0,w,y);c.clip()
    ridge(0,'#4a8288',false);ridge(1,'#2a6070',false);ridge(2,'#164259',true);ridge(3,'#103044',true)
    c.restore()
    const depth=h-y
    c.fillStyle=gradient(c.createLinearGradient(0,y,0,h),[[0,'#53979c'],[.28,'#28576a'],[1,'#0b1a2a']]);c.fillRect(0,y,w,depth)
    for(let i=0;i<depth;i+=.9){
      const b=i/depth, offset=(rnd()-.5)*b*33
      c.globalAlpha=.45-b*.22
      c.drawImage(canvas,0,(y-i*.81-2)*scale,w*scale,1.5*scale,offset,y+i,w,1.2)
    }
    for(let i=0;i<w*3.5;i++){
      const b=rnd(),u=rnd()*w
      c.globalAlpha=(1-b*.6)*rnd()*.35
      line(u,y+b*depth,u+2+rnd()*(4+25*b),y+b*depth,rnd()<.43?'#78ccce':'#09253c',.3+rnd()*.8)
    }
    for(let i=0;i<670;i++){
      const b=rnd()**1.5, width=R*(.56+.95*b)
      const u=x+(rnd()+rnd()+rnd()-1.5)*width, v=y+b*depth
      c.globalAlpha=(1-b**.55)*rnd()*.88
      line(u,v,u+(rnd()-.48)*R*.57,v,'#eaffd7',.35+rnd()*1.25)
    }
    c.globalAlpha=1
    // Forested headlands frame the water.
    for(const side of [1,-1]){
      const length=side===1?(w-x)*.67:x*.73
      const col=side===1?'#091a2a':'#0b1e2d'
      for(let j=0;j<length;j++){
        const u=side===1?w-j:j, ratio=1-j/length
        const v=y+s*(.065+.14*ratio+.012*Math.cos(j*.048))
        c.fillStyle=col;c.fillRect(u,v-s*(.11*ratio+.016),1.3,s*(.11*ratio+.02)+rnd()*2)
        if (rnd()<.62) pine(u,v-s*.065*ratio,s*(.035+ratio**1.7*(.13+rnd()**3*.34)),col)
      }
    }
    c.fillStyle=mobile?gradient(c.createLinearGradient(0,0,0,h),[[0,'#111f30'],[.35,'#111f30fa'],[.51,'#111f3080'],[.59,'#111f3000']]):
     gradient(c.createLinearGradient(0,0,w,0),[[0,'#101e2ef7'],[.25,'#101e2ee8'],[.47,'#101e2e89'],[.66,'#101e2e00']])
    c.fillRect(0,0,w,h)
    // Very fine grain on the paper.
    for (let i=0;i<w*h*.079;i++){
      c.fillStyle=i%2?'#defafa0c':'#06132a10';c.fillRect(rnd()*w,rnd()*h,.7,.7)
    }
  }
  draw()
  const observer=new ResizeObserver(draw);observer.observe(canvas)
  return ()=>observer.disconnect()
}
