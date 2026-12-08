import {describe,it,expect,vi} from 'vitest';
import * as THREE from 'three';
import {createAvatarAssetLifetime} from '../lib/avatar-asset-lifetime';

describe('human preview resource lifetime',()=>{
 it('releases geometry, shared textures, original materials and skeletons once',()=>{
  const lifetime=createAvatarAssetLifetime();
  const geometry=new THREE.BoxGeometry();
  const texture=new THREE.Texture();
  const original=new THREE.MeshStandardMaterial({map:texture});
  const replacement=original.clone();
  const atlas=new THREE.Texture();replacement.map=atlas;
  const root=new THREE.Group();
  const skin=new THREE.SkinnedMesh(geometry,replacement);
  const bone=new THREE.Bone();skin.add(bone);
  const skeleton=new THREE.Skeleton([bone]);skin.bind(skeleton);
  root.add(skin,new THREE.Mesh(geometry,replacement));
  const spies=[geometry,texture,atlas,original,replacement,skeleton].map(r=>vi.spyOn(r,'dispose'));
  lifetime.own(root);lifetime.ownMaterial(original);
  expect(spies.every(s=>s.mock.calls.length===0)).toBe(true);
  lifetime.close();lifetime.close();
  for(const spy of spies)expect(spy).toHaveBeenCalledTimes(1);
 });
 it('disposes a model that arrives after cancellation without touching another session',()=>{
  const cancelled=createAvatarAssetLifetime(),active=createAvatarAssetLifetime();
  const late=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
  const stillVisible=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
  const lateSpy=vi.spyOn(late.geometry,'dispose'),visibleSpy=vi.spyOn(stillVisible.geometry,'dispose');
  cancelled.close();active.own(stillVisible);cancelled.own(late);cancelled.own(late);
  expect(lateSpy).toHaveBeenCalledTimes(1);
  expect(visibleSpy).not.toHaveBeenCalled();
  active.close();expect(visibleSpy).toHaveBeenCalledTimes(1);
 });
});
