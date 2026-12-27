// The source contains one sunset and a photographed ridge. Sample the cloud
// layer only, keeping the skyline free for Tandil's elevation grid. Use the
// same azimuth and solar disc in sky, lake and shop glass.
export const atmosphere = `
const vec3 sunDir=vec3(.6092077,.5076731,-.6092077);
vec3 airLight(vec3 d) {
  float warmth=pow(max(0.,dot(d, sunDir)),4.);
  return mix(vec3(.739,.788,.827),vec3(.998,.791,.595),warmth);
}
vec3 skyLight(sampler2D pano, vec3 d) {
  float elevation=asin(clamp(d.y,-1.,1.));
  float u=atan(d.x,-d.z)*.15915494+.515;
  u=fract(u);
  float v=clamp(.409+elevation*.70,.409,.995);
  // Cross-fade the two ends of the original panorama outside the solar arc.
  vec3 cloud=texture2D(pano,vec2(.02+.96*u,v)).rgb;
  float seam=smoothstep(.38,.5,abs(u-.5));
  vec3 bridge=texture2D(pano,vec2(.18+.33*min(u,1.-u),v)).rgb;
  cloud=mix(cloud,bridge,seam);
  float alignment=max(0.,dot(d,sunDir));
  float forward=pow(alignment,7.);
  vec3 sky=mix(airLight(d),cloud,smoothstep(-.025,.22,d.y));
  sky=mix(sky,vec3(.124,.315,.532),smoothstep(.59,.98,d.y));
  sky+=vec3(.26,.148,.053)*forward+vec3(.42,.345,.23)*pow(alignment,290.);
  return mix(sky,vec3(1.,.991,.924),smoothstep(.999946,.999982,alignment));
}
`;
