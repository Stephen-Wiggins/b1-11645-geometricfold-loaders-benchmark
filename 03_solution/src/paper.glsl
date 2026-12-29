#define SCALE 1.89
#define MAXSTEPS 109
#define STEP .82
#define GRAIN .032
void camera(inout vec3 ro,inout vec3 rd){
 float pitch=.46+.1*sin(t),yaw=.70+.21*cos(t)+variation*.26;
 ro.yz=spin(pitch)*ro.yz;rd.yz=spin(pitch)*rd.yz;
 ro.xz=spin(yaw)*ro.xz;rd.xz=spin(yaw)*rd.xz;
}
float fold(){return .5+.5*cos(t);}
float angle(float i){return (i-7.)*(.008+.09*fold())+.12*sin(t);}
float disp(float i){return (i-7.)*(.076+.035*fold());}
vec3 page(vec3 p,float i){
 p.xz=spin(angle(i))*p.xz;
 p.y-=disp(i);
 p.y-=(.07+.09*fold())*(abs(p.x-p.z)-.58);
 return p;
}
vec2 scene(vec3 p){
 float r=length(p.xz);
 if(r>1.15||abs(p.y)>1.1)return vec2(max(.001,max(r-1.05,abs(p.y)-1.02)),0.);
 float id=clamp(round(p.y/(.076+.035*fold()))+7.,0.,14.);
 vec2 h=vec2(3.);
 for(int j=-2;j<=2;j++){
 float i=clamp(id+float(j),0.,14.);
 vec3 q=page(p,i);
 float d=box(q,vec3(.695,.014,.695))-.005;
 h=nearD(h,vec2(d,i));
 }
 return vec2(min(h.x,.14),h.y);
}
vec3 background(vec2 uv){
 if(layers.x<.5)return vec3(.966,.948,.902);
 vec3 c=mix(vec3(.755,.70,.635),vec3(1.,.985,.942),smoothstep(-1.32,1.1,uv.y-uv.x*.63));
 c-=layers.y*vec3(.21,.203,.182)*exp(-sq((uv.y+.717)*10.)-sq((uv.x-.04)*2.3));
 c-=layers.y*vec3(.11,.1,.09)*exp(-sq((uv.y+.718)*4.3)-sq((uv.x-.16)*1.85));
 return c;
}
float shadow(vec3,vec3);
float occlusion(vec3,vec3);
vec3 shade(vec3 p,vec3 n,vec3 rd,float id){
 vec3 q=page(p,id), l=normalize(vec3(-.62,.9,.48));
 float ridge=abs(q.x-q.z);
 float s=shadow(p+n*.003,l), ao=occlusion(p,n);
 float paper=rnd(floor(q.xz*666.));
 float f=.5+.5*dot(n,l);
 vec3 dye=mix(vec3(.0025,.037,.034),vec3(.032,.196,.143),id/14.);
 if(id==2.||id==11.)dye=vec3(.79,.385,.105);
 float gloss=pow(sat(dot(reflect(rd,n),l)),10.);
 float light=(.13+.48*sat(n.y*.5+.5))*(.33+.67*ao)+1.65*s*sat(dot(l,n));
 float side=smoothstep(.4,.94,abs(n.y));
 vec3 c=dye*(light*ao*(.93+.12*paper));
 c+=mix(vec3(.022,.045,.037),vec3(.051,.045,.028),float(id==11.||id==2.))*(1.-side)*(.17+f*.6)*ao;
 c+=vec3(.095)*gloss*s+.012*pow(1.-sat(dot(n,-rd)),4.);
 c+=vec3(.105,.122,.084)*exp(-ridge*180.);
 if(id==14.){
 float crease=min(abs(q.x+q.z),min(abs(q.x),abs(q.z)));
 float ext=max(abs(q.x),abs(q.z));
 c*=1.-.22*exp(-crease*115.);
 c*=1.+.08*sign(q.x+q.z)+.04*sign(q.x*q.z);
 c+=vec3(.42,.19,.035)*(1.-smoothstep(.002,.006,abs(ext-.624)));
 }
 return film(c);
}
vec3 finishColor(vec3 c,vec2 uv,vec3 ro,vec3 rd,float z){
 if(layers.x>.5 && (z>5.8||z<0.)){
  vec2 q=abs(fract(uv*9.+.5)-.5);
  float l=1.-smoothstep(.0,.018,min(q.x,q.y));
  c-=.029*l;
 }
 if(layers.z>.5){
  float angle=fract(atan(uv.x,uv.y)/tau+1.);
  float radius=length(uv),px=2./min(size.x,size.y);
  float dotD=length(uv-.866*vec2(sin(phase),cos(phase)));
  vec3 ink=preset==0?vec3(.03,.32,.272):preset==1?vec3(.66,.23,.07):vec3(.15,.222,.37);
  float line=1.-smoothstep(0.,px*1.15,abs(radius-.866));
  c=mix(c,ink,line*(angle<amount?.75:.18));
  c=mix(c,ink,1.-smoothstep(.012,.012+px,dotD));
 }
 return c;
}
