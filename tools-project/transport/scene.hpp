#pragma once
#include <algorithm>
#include <cmath>
#include <vector>

struct V {
  float x, y, z;
  float axis(int k) const { return k==0 ? x : k==1 ? y : z; }
  V operator+(V b) const { return {x+b.x,y+b.y,z+b.z}; }
  V operator-(V b) const { return {x-b.x,y-b.y,z-b.z}; }
  V operator*(V b) const { return {x*b.x,y*b.y,z*b.z}; }
  V operator*(float s) const { return {x*s,y*s,z*s}; }
};
inline float dot(V a,V b){ return a.x*b.x+a.y*b.y+a.z*b.z; }
inline V cross(V a,V b){ return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x}; }
inline V unit(V a){ return a*(1/std::sqrt(dot(a,a))); }

struct Triangle {
  V a,b,c,albedo;
  V center() const { return (a+b+c)*(1.f/3); }
  float intersect(V origin,V dir) const {
    V u=b-a, v=c-a, p=cross(dir,v), t=origin-a;
    float det=dot(u,p);
    if(std::abs(det)<1e-9f)return -1;
    float s=dot(t,p)/det;
    if(s<0 || s>1)return -1;
    V q=cross(t,u);
    float r=dot(dir,q)/det;
    if(r<0 || r+s>1)return -1;
    return dot(v,q)/det;
  }
};
struct Node {
  V lo{1e6,1e6,1e6}, hi{-1e6,-1e6,-1e6};
  int first=0,last=0,left=-1,right=-1,axis=0;
  void add(V p){
    lo={std::min(lo.x,p.x),std::min(lo.y,p.y),std::min(lo.z,p.z)};
    hi={std::max(hi.x,p.x),std::max(hi.y,p.y),std::max(hi.z,p.z)};
  }
  bool touches(V o,V inv,float limit)const{
    V a=(lo-o)*inv,b=(hi-o)*inv;
    float near=std::max({0.f,std::min(a.x,b.x),std::min(a.y,b.y),std::min(a.z,b.z)});
    float far=std::min({limit,std::max(a.x,b.x),std::max(a.y,b.y),std::max(a.z,b.z)});
    return near<=far;
  }
};
struct Scene {
  std::vector<Triangle> triangles;
  std::vector<Node> nodes;
  int build(int first,int last){
    int id=nodes.size();
    nodes.emplace_back();
    Node n;
    n.first=first;
    n.last=last;
    for(int i=first;i<last;i++){
      auto &t=triangles[i];
      n.add(t.a); n.add(t.b); n.add(t.c);
    }
    if(last-first>6){
      V d=n.hi-n.lo;
      int k=n.axis=d.x>d.y && d.x>d.z ? 0 : d.y>d.z ? 1 : 2;
      int split=(first+last)/2;
      auto begin=triangles.begin();
      std::nth_element(begin+first,begin+split,begin+last,[k](const Triangle&a,const Triangle&b){
        return a.center().axis(k)<b.center().axis(k);
      });
      n.left=build(first,split);
      n.right=build(split,last);
    }
    nodes[id]=n;
    return id;
  }
  const Triangle* hit(V o,V dir,float& limit,bool shadow=false)const{
    V inv{1/dir.x,1/dir.y,1/dir.z};
    const Triangle* found=nullptr;
    int stack[64]={0}, size=1;
    while(size){
      const Node& n=nodes[stack[--size]];
      if(!n.touches(o,inv,limit))continue;
      if(n.left>=0){
        bool forward=dir.axis(n.axis)>0;
        stack[size++]=forward?n.right:n.left;
        stack[size++]=forward?n.left:n.right;
        continue;
      }
      for(int i=n.first;i<n.last;i++){
        float distance=triangles[i].intersect(o,dir);
        if(distance>.001f && distance<limit){
          found=&triangles[i];
          if(shadow)return found;
          limit=distance;
        }
      }
    }
    return found;
  }
};
