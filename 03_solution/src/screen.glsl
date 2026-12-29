#version 300 es
void main(){
vec2 p=vec2(ivec2(gl_VertexID<<1,gl_VertexID)&2);
gl_Position=vec4(p*2.-1.,0.,1.);
}
