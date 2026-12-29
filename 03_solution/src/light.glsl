#version 300 es
precision highp float;
uniform float phase;
uniform vec2 size;
out vec4 frag;
uniform vec3 layers;
uniform float variation;
uniform int preset;
uniform float amount;
uniform vec2 outline[24];
uniform float amplitude;
const float pi=3.141592654;
const float tau=6.283185308;
float t;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float box(vec3 p,vec3 s){vec3 d=abs(p)-s;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
float cyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float tube(vec3 p,vec2 s){return length(vec2(length(p.xz)-s.x,p.y))-s.y;}
float ring(vec3 p,float r,float w,float h){vec2 d=abs(vec2(length(p.xz)-r,p.y))-vec2(w,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
vec2 nearD(vec2 a,vec2 b){return a.x<b.x?a:b;}
float mixD(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k/6.;}
float rnd(vec2 p){vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
float boxlight(vec2 p,vec2 s,float b){vec2 d=abs(p)-s;return 1.-smoothstep(-b,b,max(d.x,d.y));}
vec3 studio(vec3 p, float b){
p.xz=spin(.24)*p.xz;
float y=p.y+.11*p.x;
vec3 c=vec3(.009,.013,.021)+vec3(.034,.047,.063)*smoothstep(-.2,.58,y);
c+=vec3(.34,.402,.49)*smoothstep(.05,.9,y);
c+=vec3(1.,.96,.88)*6.*boxlight(p.xz+vec2(.43,.24),vec2(.31,.62),.028+b)*step(.0,y);
c+=vec3(.85,.89,1.)*2.7*boxlight(p.xz-vec2(.46,.23),vec2(.20,.60),.035+b)*step(0.,y);
c+=vec3(1.,.93,.8)*4.2*boxlight(vec2(y+.07,p.z+.15),vec2(.108,.34),.012+b)*step(.1,p.x);
c+=vec3(.67,.84,1.)*3.1*boxlight(vec2(y-.04,p.z+.11),vec2(.075,.67),.008+b)*step(.0,-p.x);
c+=vec3(.53,.34,.205)*smoothstep(.01,.63,-y);
c+=vec3(1.,.65,.35)*.7*exp(-abs(y+.58)*8.);
c+=vec3(.32,.42,.56)*smoothstep(.0,.5,-p.z);
c*=1.-.94*boxlight(vec2(y-.32,p.x),vec2(.15,.85),.018+b)*step(-.42,p.z);
return c;
}
vec3 film(vec3 x){
x=max(x,vec3(.0));return pow(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.),vec3(.454545));
}

uniform vec2 origin;
uniform float renderSpan,offsetY,shapeShift;
