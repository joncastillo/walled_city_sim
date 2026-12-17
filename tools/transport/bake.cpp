#include "lighting.hpp"
#include "../../world/kowloon/kwong-ming/workshop/bake-lamps.hpp"
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <thread>
#include <atomic>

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
        sum=sum+trace(scene,p,rng,rng.cosine({0,1,0}),lamps);
      }
      pixels[y*width+x]=sum*(1.f/samples);
    }
  });
  for(auto& t:workers)t.join();
  std::ofstream out(argv[2],std::ios::binary);
  out.write((char*)pixels.data(),pixels.size()*sizeof(V));
  return out?0:3;
}
