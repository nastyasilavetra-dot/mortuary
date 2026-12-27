import * as T from 'three'

// An etched edge belongs to the visible silhouette. Use the depth buffer so that
// the cut passes across the jaw and hand without drawing the hidden triangles.
export function engraving(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera) {
  const size = new T.Vector2()
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    samples: 2,
  })
  const sheet = new T.Scene()
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const material = new T.ShaderMaterial({
    uniforms: {
      paint: { value: target.texture },
      depth: { value: target.depthTexture },
      extent: { value: size },
    },
    vertexShader: `varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 st;
  uniform sampler2D paint,depth;
  uniform vec2 extent;
  float speck(vec2 p){
   vec3 n=fract(p.xyx*.1031);
   n+=dot(n,n.yzx+33.33);
   return fract((n.x+n.y)*n.z);
  }
  float bleed(vec2 p){
   vec2 a=floor(p), f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(speck(a),speck(a+vec2(1.,0.)),f.x),
              mix(speck(a+vec2(0.,1.)),speck(a+1.),f.x),f.y);
  }
  float tone(vec3 c){return sqrt(max(0.,dot(c,vec3(.27,.61,.12))));}
  vec2 sampleAt(vec2 uv){return vec2(1.-texture2D(depth,uv).r,tone(texture2D(paint,uv).rgb));}
  void main(){
   vec2 q=gl_FragCoord.xy;
   float grain=speck(q)-.5;
   float wiggle=sin(q.y*.043+sin(q.x*.058))*sin(q.x*.029)+grain*.6;
   vec2 pix=1./extent;
   // A stable uneven hand. Vary pressure over a long stroke, with shorter
   // broken fibres inside. There is deliberately no time input to this pass.
   float scale=clamp(extent.x/1120.,.68,1.75);
   vec2 p=q/scale;
   float drift=bleed(p*vec2(.014,.023));
   float pull=bleed(p*vec2(.096,.009)+83.);
   float nib=bleed(p*.112);
   float pressure=smoothstep(.31,.8,drift*.7+.3*pull);
   vec2 jitter=vec2((drift-.5)*3.6+(nib-.5)*.93,
      (bleed(p*.019+42.)-.5)*3.3+4.2*pow(pull,6.)+(.5-nib)*.62);
   jitter*=1.-.48*smoothstep(.011,.023,1.-texture2D(depth,st).r);
   vec2 at=st+pix*(jitter*scale+vec2(wiggle,.55*wiggle)*.52);
   float spread=mix(.64,1.73,pressure*pressure);
   vec2 c=sampleAt(at);
   vec2 dx=vec2(spread*pix.x,0.);
   vec2 dy=vec2(0.,spread*pix.y);
   vec2 d=abs(sampleAt(at+dx)+sampleAt(at-dx)-2.*c)+abs(sampleAt(at+dy)+sampleAt(at-dy)-2.*c);
   vec3 col=texture2D(paint,at).rgb;
   float sat=smoothstep(.03,.17,col.r-max(col.g,col.b)*2.);
   float weight=smoothstep(.0001,.008,c.x);
   float contour=smoothstep(.016,.18,d.x/(c.x+.0001))*mix(.27,.95,weight);
   contour*=smoothstep(.00016,.0017,max(c.x,d.x));
   float etch=smoothstep(.115,.49,d.y);
   float L=clamp(c.y,0.,1.);
   float dry=(nib-.5)*.7+sin(p.y*.12+drift*9.)*.34;
   float hatch=sin((q.x*.98+q.y*.51+wiggle+dry+sin(q.x*.017)*1.8)*1.7);
   float crossH=sin((q.y*.65-q.x*.29+dry+wiggle*.53)*1.74);
   float density=clamp(.863-L+grain*.18+(drift-.5)*.085,0.,1.);
   float lines=smoothstep(1.-density*1.9,1.1-density*1.6,hatch)*.39;
   lines+=smoothstep(.32,.73,density)*smoothstep(.39,.85,crossH)*.43;
   vec3 soot=vec3(.009,.018,.023);
   vec3 paper=vec3(.936,.896,.794);
   vec3 ink=mix(soot,vec3(.152,.217,.22),smoothstep(.048,.54,L));
   ink=mix(ink,paper,smoothstep(.345,.865,L));
   ink=mix(ink,soot,lines*(1.-smoothstep(.72,.9,L)));
   ink=mix(ink,vec3(.62,.029,.009)*(.53+L*1.25),sat*.96);
   ink=mix(ink,soot,clamp(max(contour,etch*.68)*(.63+pressure*.65+grain*.48),0.,1.));
   float twin=sampleAt(at+pix*scale*vec2(1.+2.*nib,2.*sin(q.x*.011)+1.)).y;
   ink=mix(ink,soot,.42*pressure*smoothstep(.07,.48,L-twin));
   ink*=1.+grain*.115+.008*sin(q.y*.92);
   gl_FragColor=vec4(ink,1.);
   #include <colorspace_fragment>
  }`,
  })
  sheet.add(new T.Mesh(new T.PlaneGeometry(2, 2), material))
  return () => {
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(sheet, lens)
  }
}
