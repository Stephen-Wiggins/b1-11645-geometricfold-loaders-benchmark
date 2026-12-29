vec3 normalAt(vec3 p){
vec2 e=vec2(.0013,0.);
return normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,scene(p+e.yxy).x-scene(p-e.yxy).x,scene(p+e.yyx).x-scene(p-e.yyx).x));
}
float occlusion(vec3 p,vec3 n){
float c=0.;
for(int i=1;i<=5;i++){
float r=.018*pow(2.,float(i));c+=max(0.,r-scene(p+n*r).x)/r;
}
return clamp(1.-c*.215,.12,1.);
}
float shadow(vec3 p,vec3 dir){
float r=.012,vis=1.;
for(int i=0;i<15;i++){float d=scene(p+dir*r).x;vis=min(vis,7.*d/r);r+=clamp(d,.012,.23);if(vis<.001||r>1.6)break;}
return sat(vis);
}
void main(){
 t=phase+variation;
 vec2 uv=(2.*(gl_FragCoord.xy-origin)-size+vec2(0.,offsetY))/renderSpan;
 vec3 ro=vec3(uv*SCALE,3.8),rd=vec3(0,0,-1);
 camera(ro,rd);
 vec3 c=background(uv);
 float z=1.9;
 vec2 h=vec2(5.);vec3 p;
 if(preset==0 && layers.y>.5)for(int j=0;j<MAXSTEPS;j++){
  p=ro+rd*z;h=scene(p);if(h.x<.00065||z>5.8)break;
  z+=h.x*STEP;
 }
 if(h.x<.00065&&z<5.8){
 vec3 n=normalAt(p);
 c=shade(p,n,rd,h.y);
 }
 if(layers.y>.5 && preset!=0){
 vec2 obj=uv*1.89;
 c=preset==1?petals(obj):relief(obj);
 z=0.;
 }
 c=finishColor(c,uv,ro,rd,z);
 float grain=(rnd(gl_FragCoord.xy)-.5)*GRAIN;
 frag=vec4(c+grain,1.);
}
