// @ts-nocheck: moved unchanged from the single-file app; type it next.
const FS=`precision highp float;varying vec2 uv;uniform sampler2D cur,src,wide,mid,fine,mask,lo,los;uniform float fsl,fsh,lutN,lutA;
uniform float copy,useMask,amt,smoothA,blurA,shp,cla,expo,con,hi,sh,temp,tint,sat,vib,bal,vig,grain,c0,c1,c2,c3,c4,useMix;uniform vec3 gs,gm,gh,mx3[9];uniform float H9[9],nr,cnr,lk,lca,lv,gsz,wh,bk,dz,tex;uniform vec3 p0,p1,p2,p3,p4;
float pw(float x,float a,float b,float c,float d,float e){float q=clamp(x,0.,255.)/63.75;return q<1.?mix(a,b,q):q<2.?mix(b,c,q-1.):q<3.?mix(c,d,q-2.):mix(d,e,q-3.);}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
float f(float n,float h){float k=mod(n+h/60.,6.);return 1.-max(0.,min(k,min(4.-k,1.)));}
vec3 hue(float h){vec3 c=vec3(f(5.,h),f(3.,h),f(1.,h));return c-lum(c);}
void main(){vec4 P=texture2D(cur,uv);if(copy>2.5){vec3 q=clamp(P.rgb,0.,1.)*(lutN-1.);float b0=floor(q.b),b1=min(b0+1.,lutN-1.);vec2 o=vec2((q.r+.5)/(lutN*lutN),(q.g+.5)/lutN);vec3 L=mix(texture2D(mask,o+vec2(b0/lutN,0.)).rgb,texture2D(mask,o+vec2(b1/lutN,0.)).rgb,q.b-b0);gl_FragColor=vec4(mix(P.rgb,L,lutA),P.a);return;}
if(copy>1.5){vec2 e=uv-.5;float r2=dot(e,e);vec2 o=e*(1.+lk*r2)/(1.+max(lk,0.)*.5);vec3 r=vec3(texture2D(cur,.5+o*(1.+lca)).r,texture2D(cur,.5+o).g,texture2D(cur,.5+o*(1.-lca)).b);gl_FragColor=vec4(r*(1.+lv*r2*2.),P.a);return;}
if(copy>.5){gl_FragColor=P;return;}
float k=useMask>.5?texture2D(mask,uv).a*amt:1.;vec3 p=P.rgb*255.,d=texture2D(src,uv).rgb*255.,m=texture2D(mid,uv).rgb*255.,c=p;
c+=(m-c)*smoothA*max(0.,1.-abs(d.g-m.g)/40.);c+=(m-c)*blurA;
c+=(d-texture2D(fine,uv).rgb*255.)*shp;c+=(d-texture2D(wide,uv).rgb*255.)*cla;c+=(texture2D(fine,uv).rgb-m/255.)*255.*tex;vec3 w=texture2D(wide,uv).rgb*255.;float hz=min(w.r,min(w.g,w.b))*max(dz,0.)*.6;c=(c-hz)/(1.-hz/255.);c=mix(c,vec3(215.),max(-dz,0.)*.5);
vec3 fi=texture2D(fine,uv).rgb*255.;c+=(fi-d)*nr*max(0.,1.-abs(d.g-fi.g)/30.);c+=((m-lum(m))-(d-lum(d)))*cnr;
vec3 LF=texture2D(lo,uv).rgb*255.;c+=(texture2D(los,uv).rgb*255.-LF)*fsl+(d-LF)*fsh;
c=(c*expo-128.)*con+128.;
float n=clamp(lum(c),0.,255.),t=n/255.,q=n/63.75;
float cv=q<1.?mix(c0,c1,q):q<2.?mix(c1,c2,q-1.):q<3.?mix(c2,c3,q-2.):mix(c3,c4,q-3.);
float lift=sh*.8*(1.-t)*(1.-t)+hi*.8*t*t+cv*.64+wh*.7*t*t*t*t+bk*.7*(1.-t)*(1.-t)*(1.-t)*(1.-t);
c+=vec3(lift+temp*.4,lift-tint*.3,lift-temp*.4);
c+=vec3(pw(c.r,p0.r,p1.r,p2.r,p3.r,p4.r),pw(c.g,p0.g,p1.g,p2.g,p3.g,p4.g),pw(c.b,p0.b,p1.b,p2.b,p3.b,p4.b))*.64;
float Y=lum(c),M=max(c.r,max(c.g,c.b)),ch=M-min(c.r,min(c.g,c.b)),sa=1.+sat+vib*(1.-min(1.,ch/255.));
if(useMix>.5&&ch>4.){float h=M==c.r?(c.g-c.b)/ch:M==c.g?(c.b-c.r)/ch+2.:(c.r-c.g)/ch+4.;h=mod(h*60.+360.,360.);
vec3 v=vec3(0.);for(int j=0;j<8;j++){if(h>=H9[j]&&h<H9[j+1])v=mix(mx3[j],mx3[j+1],(h-H9[j])/(H9[j+1]-H9[j]));}
c+=(hue(mod(h+v.x*.6+360.,360.))-hue(h))*ch;Y=lum(c);sa*=1.+v.y/100.;float li=v.z*.6*min(1.,ch/80.);c+=li;Y+=li;}
c=Y+(c-Y)*sa;
float z=clamp(Y/255.+bal,0.,1.);c+=gs*(1.-z)*(1.-z)+gm*2.*z*(1.-z)+gh*z*z;
vec2 e=uv-.5;c*=1.-vig*dot(e,e);
c+=(fract(sin(dot(floor(gl_FragCoord.xy/gsz),vec2(12.9898,78.233)))*43758.5453)-.5)*grain;
gl_FragColor=vec4(mix(p,c,k)/255.,P.a);}`;
export { FS };
