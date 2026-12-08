import * as THREE from 'three';

// These resources belong to a single GLTF loading session. Never dispose
// an asset owned by another mounted preview.
export function createAvatarAssetLifetime(){
 const roots=new Set<THREE.Object3D>();
 const extraMaterials=new Set<THREE.Material>();
 const disposed=new Set<{dispose:()=>void}>();
 let closed=false;
 function release(resource:{dispose:()=>void}){
  if(disposed.has(resource))return;
  disposed.add(resource);
  resource.dispose();
 }
 function releaseMaterial(material:THREE.Material){
  for(const value of Object.values(material)){
   if(value instanceof THREE.Texture)release(value);
  }
  release(material);
 }
 function releaseRoot(root:THREE.Object3D){
  root.traverse(object=>{
   if(!(object instanceof THREE.Mesh))return;
   release(object.geometry);
   const materials=Array.isArray(object.material)?object.material:[object.material];
   for(const material of materials)releaseMaterial(material);
   if(object instanceof THREE.SkinnedMesh)release(object.skeleton);
  });
 }
 return {
  own<T extends THREE.Object3D>(root:T):T{
   if(closed)releaseRoot(root);else roots.add(root);
   return root;
  },
  ownMaterial(material:THREE.Material){
   if(closed)releaseMaterial(material);else extraMaterials.add(material);
  },
  close(){
   if(closed)return;
   closed=true;
   for(const root of roots)releaseRoot(root);
   for(const material of extraMaterials)releaseMaterial(material);
   roots.clear();extraMaterials.clear();
  }
 };
}
