// Pleated rosette. Each sector has two physical creases and a raised lip.
// The same compound pulse drives the crest height and the live reading.
vec3 petals(vec2 p){
 float r=length(p),a=atan(p.y,p.x)-t;
 float w=a+.36*r+.098*sin(a*3.-t);
 float k=fract(w*36./tau);
 float v=abs(k*2.-1.);
 float wave=sin(5.*a+2.*t+.59*r);
 float rise=sin(3.*a-2.*t);
 float ro=1.066+(.114+.123*amplitude)*wave+.084*rise;
 float ri=.324+.055*sin(5.*a+t);
 float outEdge=ro+.086*(v-.5),inEdge=ri+.048*v;
 float occ=smoothstep(0.,.055,outEdge-r)*smoothstep(0.,.042,r-inEdge);
 float q=sat((r-ri)/(ro-ri));
 float f=k<.5?(.5+.24*v):(.2+.22*v);
 float light=.83+.27*cos(a+2.4)+.2*wave;
 vec3 paper=mix(vec3(.308,.035,.009),vec3(.915,.202,.045),.35+.59*q);
 vec3 gold=vec3(.98,.574,.19);
 if(mod(floor(w*36./tau),9.)==0.)paper=mix(gold,vec3(.95,.359,.041),q);
 vec3 c=film(paper*(f*light*light)*1.68*(.63+.37*q));
 c+=vec3(.21,.14,.073)*exp(-abs(1.-v)*15.);
 c*=.76+.24*occ;
 c+=vec3(.27,.22,.135)*(1.-smoothstep(.002,.01,abs(q-.868)));
 vec3 bg=background(p/1.89);
 float drop=(1.-smoothstep(.0,.4,abs(r-.76)))*exp(-sq((r-.83)/.57));
 bg*=1.-.24*drop;
 if(r<inEdge||r>outEdge){
  if(r<.26){
   
   float dart=.35+.65*step(.5,sin(a*4.+3.*t));
   bg-=vec3(.1,.28,.37)*dart*(1.-smoothstep(.002,.01,abs(r-.215)));
   bg-=vec3(.09,.145,.20)*(1.-smoothstep(.001,.01,abs(r-.139)));
  }
  if(r<.063+.042*amplitude){
   vec2 q=p/(.063+.042*amplitude);
   bg=film(vec3(.61,.224,.03)*(.32+.73*length(q)+2.8*exp(-length(q-vec2(-.3,.44))*6.)));
  }
  return bg;
 }
 return c;
}
// The aperture is cut from the same 24-point outline as the vector study.
float rayRadius(vec2 dir){
 float m=0.;
 vec2 prev=outline[23];
 for(int j=0;j<24;j++){
  vec2 cur=outline[j];
  float a=prev.x*dir.y-prev.y*dir.x;
  float b=cur.x*dir.y-cur.y*dir.x;
  if(a>=0.&&b<=0.){
   m=dot(mix(prev,cur,a/max(.00001,a-b)),dir);break;
  }
  prev=cur;
 }
 return m;
}
vec3 relief(vec2 p){
 vec3 col=background(p/1.89);
 float pitch=radians(7.+3.*sin(phase+shapeShift));
 vec2 q=spin(radians(amount*72.+shapeShift*18.))*vec2(p.x,-p.y);
 vec2 sun=spin(radians(amount*72.+shapeShift*18.))*normalize(vec2(-.7,-1.));
 for(int j=0;j<14;j++){
  float i=float(j),r=length(q);
  float s=1.254*pow(.885,i);
  if(r>s*1.26)break;
  vec2 dir=q/max(.00001,r);
  float extent=rayRadius(dir)*s;
  float d=r-extent;
  col*=1.-.5*exp(-abs(d)*23.);
  if(d<.0){
   vec3 blue=mix(vec3(.037,.118,.243),vec3(.003,.014,.053),i/13.);
   if(j==3||j==10)blue=vec3(.56,.235,.045);
   float facing=sat(dot(dir,sun)*.5+.5);
   col=film(blue*(.42+1.36*facing)*(.75+.27*sin(6.*atan(dir.y,dir.x)+i*.07)));
   col+=vec3(.17,.16,.145)*(1.-smoothstep(.0008,.007,abs(d)));
   col+=vec3(.14,.103,.043)*exp(-abs(d+.024)*228.);
  }
  q=spin(pitch)*(q-vec2(-.005,-.012));
  sun=spin(pitch)*sun;
 }
 return col;
}
