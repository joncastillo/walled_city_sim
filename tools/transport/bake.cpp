#include "scene.hpp"
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <thread>
#include <atomic>

struct Lamp { V pos, color; float power, range; };
const Lamp lamps[]={
  {{.34,2.26,5.02},{.60,.72,1},.92,3.45},
  {{-.49,1.83,1.45},{1,.051,.015},1.38,2.35},
  {{.49,1.98,-1.78},{.142,.83,.59},1.4,2.35},
  {{3.12,2.13,1.28},{1,.72,.32},4.7,3.1},
  {{-2.87,1.99,2.16},{1,.79,.51},3.85,3.35},
  {{3.49,1.99,-3.96},{1,.61,.25},6,4.7},
};

struct Sampler {
  unsigned seed;
  float next(){
    seed^=seed<<13; seed^=seed>>17; seed^=seed<<5;
    return (seed>>8)*(1.f/16777216);
  }
  V cosine(V normal){
    float z=2*next()-1, a=6.2831853f*next(), r=std::sqrt(1-z*z);
    V d=normal+V{r*std::cos(a),r*std::sin(a),z};
    return dot(d,d)<1e-9f?normal:unit(d);
  }
};

// Estimate reflected irradiance only. The browser supplies direct illumination.
V trace(const Scene& scene,V p,Sampler& rng){
  V n{0,1,0}, weight{1,1,1}, result{};
  for(int depth=0;depth<3;depth++){
    V d=rng.cosine(n);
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

int main(int argc,char** argv){
  if(argc!=4)return 1;
  Scene scene;
  std::ifstream file(argv[1],std::ios::binary);
  Triangle tri;
  static_assert(sizeof(tri)==48);
  while(file.read((char*)&tri,sizeof(tri)))scene.triangles.push_back(tri);
  if(scene.triangles.empty())return 2;
  scene.build(0,scene.triangles.size());
  constexpr int width=60,height=280;
  int samples=std::max(1,std::atoi(argv[3]));
  std::vector<V> pixels(width*height);
  std::atomic<int> row{0};
  std::vector<std::thread> workers;
  for(int worker=0;worker<6;worker++) workers.emplace_back([&](){
    for(int y;(y=row++)<height;)for(int x=0;x<width;x++){
      Sampler rng{(1u+y*width+x)*2654435761u};
      V sum{};
      for(int sample=0;sample<samples;sample++){
        V p{(x+rng.next())*.05f-1.5f,.009f,(y+rng.next())*.05f-7};
        sum=sum+trace(scene,p,rng);
      }
      pixels[y*width+x]=sum*(1.f/samples);
    }
  });
  for(auto& t:workers)t.join();
  std::ofstream out(argv[2],std::ios::binary);
  out.write((char*)pixels.data(),pixels.size()*sizeof(V));
  return out?0:3;
}
