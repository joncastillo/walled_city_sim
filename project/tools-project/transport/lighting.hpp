#pragma once
#include "scene.hpp"
struct Lamp { V pos, color; float power, range; };


struct Sampler {
  unsigned seed;
  float next(){
    seed^=seed<<13; seed^=seed>>17; seed^=seed<<5;
    return (seed>>8)*(1.f/16777216);
  }
  V sphere(){
    float z=2*next()-1, a=6.2831853f*next(), r=std::sqrt(1-z*z);
    return {r*std::cos(a),r*std::sin(a),z};
  }
  V cosine(V normal){
    V d=normal+sphere();
    return dot(d,d)<1e-9f?normal:unit(d);
  }
};

// Estimate reflected irradiance only. The browser supplies direct illumination.
template<size_t N>
V trace(const Scene& scene,V p,Sampler& rng,V first,const Lamp (&lamps)[N]){
  V n{0,1,0}, weight{1,1,1}, result{};
  for(int depth=0;depth<3;depth++){
    V d=depth?rng.cosine(n):first;
    float length=7;
    auto hit=scene.hit(p,d,length);
    if(!hit)break;
    n=unit(cross(hit->b-hit->a,hit->c-hit->a));
    if(dot(n,d)>0)n=n*(-1);
    p=p+d*length+n*.002f;
    weight=weight*hit->albedo;
    for(auto& lamp:lamps){
      V delta=lamp.pos-p;
      float r2=dot(delta,delta);
      if(r2>=lamp.range*lamp.range || dot(delta,n)<=0)continue;
      float r=std::sqrt(r2), limit=r-.025f;
      V towards=delta*(1/r);
      if(scene.hit(p,towards,limit,true))continue;
      float q=r2/(lamp.range*lamp.range), falloff=1-q*q;
      float e=lamp.power*dot(n,towards)*falloff*falloff/std::pow(std::max(r,.27f),1.65f);
      result=result+weight*lamp.color*e;
    }
  }
  return result;
}
