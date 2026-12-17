#include "lighting.hpp"
#include "../../world/kowloon/kwong-ming/workshop/bake-lamps.hpp"
#include <atomic>
#include <cstdlib>
#include <fstream>
#include <thread>

// XZ sheets spaced every 25 cm. Each row of sheets covers one incident hemisphere.
int main(int argc,char** argv){
  if(argc!=4)return 1;
  Scene scene;
  std::ifstream file(argv[1],std::ios::binary);
  Triangle tri;
  while(file.read((char*)&tri,sizeof(tri)))scene.triangles.push_back(tri);
  if(scene.triangles.empty())return 2;
  scene.build(0,scene.triangles.size());
  constexpr int width=45, depth=45, layers=12;
  const int samples=std::max(1,std::atoi(argv[3]));
  std::vector<V> atlas(width*layers*depth*6);
  std::atomic<int> row{0};
  std::vector<std::thread> threads;
  for(int i=0;i<6;i++)threads.emplace_back([&](){
    for(int j;(j=row++)<layers*depth;){
      const int y=j/depth,z=j%depth;
      for(int x=0;x<width;x++){
        V p{(x-22)*.25f,.125f+.25f*y,(z-22)*.25f};
        Sampler rng{(1u+j*width+x)*2654435761u};
        V sum[6]{};
        for(int k=0;k<samples;k++){
          V d=rng.sphere();
          V bounce=trace(scene,p,rng,d,lamps);
          for(int axis=0;axis<3;axis++){
            float c=d.axis(axis);
            auto& value=sum[axis*2+(c<0)];
            value=value+bounce*std::abs(c);
          }
        }
        for(int a=0;a<6;a++)
          atlas[(a*depth+z)*width*layers+y*width+x]=sum[a]*(4.f/samples);
      }
    }
  });
  for(auto& t:threads)t.join();
  std::ofstream out(argv[2],std::ios::binary);
  out.write((char*)atlas.data(),atlas.size()*sizeof(V));
  return out?0:3;
}
