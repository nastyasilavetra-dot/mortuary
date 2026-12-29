import * as T from 'three'

// The geometry pass stores light in red, a printing plate in green and the
// angle to the eye in blue. No colour management between these two passes.
const plates = {
  stone: 0,
  bone: 1,
  coral: 2,
  linen: 3,
  brass: 4,
  robe: 5,
  water: 6,
  night: 7,
  sun: 8,
  paving: 9,
  wet: 10,
} as const
export type Plate = keyof typeof plates
const range = Math.max(...Object.values(plates))
const scale = range.toFixed(1)
const channel = (plate: Plate) => plates[plate] / range

export function lightPass(material: T.MeshLambertMaterial, plate: Plate) {
  material.fog = false
  material.customProgramCacheKey = () => plate
  material.onBeforeCompile = (shader) => {
    if (plate === 'paving') {
      // World-space joints between the few large slabs. The thin parts
      // drop out in the distance, like a dry patch on a printing block.
      shader.vertexShader =
        'varying vec2 slab;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nslab=position.xz;',
        )
      shader.fragmentShader =
        'varying vec2 slab;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          vec2 course=(slab+vec2(.35,.113))/vec2(1.74,1.025);
          vec2 width=max(fwidth(course),vec2(.0001));
          course.x+=.5*mod(floor(course.y),2.);
          vec2 gap=abs(fract(course+.5)-.5);
          float line=1.-smoothstep(.24,1.25,min(gap.x/width.x,gap.y/width.y));
          float fault=.82+.18*sin(slab.x*9.+slab.y*13.+cos(slab.x*15.));
          outgoingLight*=1.-line*fault*min(.95, .36+.008/width.x);
          #include <opaque_fragment>
        `,
        )
    }
    shader.uniforms.plate = { value: channel(plate) }
    shader.fragmentShader =
      'uniform float plate;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float tone = sqrt(max(0.,dot(outgoingLight,vec3(.29,.58,.13))));
      float facing = abs(dot(normal,normalize(vViewPosition)));
      if(int(plate*${scale}+.5)==${plates.brass}){
        vec3 reflection=reflect(-normalize(vViewPosition),normal);
        float shine=max(0.,dot(reflection,normalize(vec3(-.58,.34,.65))));
        tone=tone*.88+pow(shine,10.)*.78+.21*pow(1.-facing,3.);
      }
      outgoingLight=vec3(tone,plate,facing);
      #include <opaque_fragment>
      `,
      )
  }
  return material
}

export const plateColor = (plate: Plate, tone: number) => new T.Color(tone, channel(plate), 1)

export function flat(plate: Plate, tone: number) {
  return new T.MeshBasicMaterial({ color: plateColor(plate, tone), side: T.DoubleSide, fog: false })
}

// One fixed grid for all three inks. Lettering and controls never enter it.
export function screenPrint(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
) {
  const size = new T.Vector2()
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const sheet = new T.Scene()
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const material = new T.ShaderMaterial({
    uniforms: {
      paint: { value: target.texture },
      depth: { value: target.depthTexture },
      extent: { value: size },
    },
    vertexShader: `void main(){gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
  uniform sampler2D paint,depth;
  uniform vec2 extent;

  const vec3 black=vec3(.0235,.0275,.0431);
  const vec3 blue=vec3(.208,.607,.765);
  const vec3 red=vec3(1.,.354,.318);
  const vec3 white=vec3(1.);

  float rank2(vec2 a){
    vec2 p=mod(a,2.);
    return 2.*mod(p.x+p.y,2.)+p.y;
  }
  float screen(vec2 p){
    // Small ordered dots hold still across breaths and camera turns.
    return (16.*rank2(p)+4.*rank2(floor(p*.5))+rank2(floor(p*.25))+.5)/64.;
  }
  float z(vec2 p) {return 1.-texture2D(depth,p).r;}
  float shade(vec2 p, float eye, vec2 v) {
    float diff=(z(p+v)+z(p-v)-2.*eye)/max(.0001,eye);
    return smoothstep(.005,.043,diff)*(1.-smoothstep(.068,.24,diff));
  }
  float fleck(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1231,.1345,.1371));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  vec3 printTone(float t, float d, vec3 spot) {
    if(t < .46) return d < smoothstep(.17,.48,t) ? spot : black;
    return 1.-d < smoothstep(.48,.89,t) ? white : spot;
  }
  void main(){
    vec2 cell=floor(gl_FragCoord.xy);
    vec2 pix=1./extent;
    vec2 at=(cell+.5)*pix;
    float center=z(at);
    if(center<=0.) {gl_FragColor=vec4(white,1.);return;}
    vec3 sampleColor=texture2D(paint,at).rgb;
    float t=sampleColor.r;
    int plate=int(sampleColor.g*${scale}+.5);
    float d=screen(cell+floor(cell.yx*vec2(0.,.5)));
    float noise=fleck(cell);
    d=mix(d,noise,.27);
    float cavity=shade(at,center,pix*vec2(4.,0.))+shade(at,center,pix*vec2(0.,4.))
      +shade(at,center,pix*vec2(8.,8.))+shade(at,center,pix*vec2(-8.,8.));
    t*=1.-min(.67,.187*cavity);
    t+=(noise-.5)*.065;
    vec3 col=printTone(t*1.195-.012,d,blue);
    if(plate==${plates.bone}){ // bone
      col=printTone(t*1.31,d,blue);
    }else if(plate==${plates.coral}){
      col=printTone(t*1.45+.085*sampleColor.b-.042,d,red);
    }else if(plate==${plates.linen}){ // the torn strip keeps its own colour even at rest in shade
      col=printTone(t*.47+.365,d,red);
    }else if(plate==${plates.wet}){
      col=printTone(t*.45+.297,d,red);
    }else if(plate==${plates.brass}){
      col=printTone(t*1.19,d,blue);
    }else if(plate==${plates.robe}){
      col=printTone(t*2.237-.112,d,blue);
    }else if(plate==${plates.water}){
      col=printTone(t,d,blue);
    }else if(plate==${plates.night}){
      col=black;
    }else if(plate==${plates.sun}){
      col=d<smoothstep(-.084,.46,sampleColor.r)?red:white;
    }

    vec2 dx=vec2(pix.x,0.),dy=vec2(0.,pix.y);
    float behind=min(min(z(at+dx),z(at-dx)),min(z(at+dy),z(at-dy)));
    float edge=(center-behind)/max(.0001,center);
    if(plate!=${plates.sun} && plate!=${plates.water} && (edge>.075 || sampleColor.b<.054)) col=black;
    gl_FragColor=vec4(col,1.);
  }`,
    depthTest: false,
    depthWrite: false,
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
