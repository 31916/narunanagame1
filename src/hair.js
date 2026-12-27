import * as T from '../vendor/three/three.module.js';

// Sweep a continuous cap from the part to a cut line around the ears and nape.
export function hairstyle(long) {
  const positions=[], colors=[], indices=[];
  const sides=64, rings=13, base=new T.Color(long?0x59382e:0x30343e);
  for(let j=0;j<=rings;j++){
    const v=j/rings;
    for(let i=0;i<=sides;i++){
      const a=i*2*Math.PI/sides, front=(1+Math.cos(a))/2;
      const fringe=.025*Math.sin(a*5+.7)+.012*Math.cos(a*11);
      const end=(long?-.32:-.095)+(long?.40:.17)*front**2.4+fringe;
      const cut=Math.acos(T.MathUtils.clamp((end-.014)/.204,-.88,.88));
      const angle=.012+v*cut;
      const sweep=a+(1-v)*.59;
      const groove=Math.cos(a*16+.65*Math.sin(a*5));
      const radius=Math.sin(Math.min(angle,long?1.65:2.05))*(1+.026*groove);
      positions.push(.161*radius*Math.sin(sweep)+.025*(1-v),
        .014+.204*Math.cos(angle)+v**3*(end-.014-.204*Math.cos(cut)),
        .166*radius*Math.cos(sweep)-.012);
      const tint=.89+.13*groove+.13*(1-v);
      colors.push(base.r*tint,base.g*tint,base.b*tint);
      if(j&&i){
        const k=j*(sides+1)+i;
        indices.push(k-sides-2,k-1,k,k-sides-2,k,k-sides-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
}
