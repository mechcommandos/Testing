/** Fetch the index once. URLs stay relative to the app's public assets root. */
export async function openWorldAssets(manifestUrl, fetcher=fetch){
  const response=await fetcher(manifestUrl);
  if(!response.ok)throw Error('Asset manifest HTTP '+response.status);
  const manifest=await response.json();
  const base=new URL('.',response.url||new URL(manifestUrl,globalThis.location.href));
  const records=new Map(manifest.assets.map(a=>[a.id,a]));
  function asset(id){
    const entry=records.get(id);
    if(!entry)throw Error('Unknown world asset '+id);
    return {...entry,url:new URL(entry.path,base).href};
  }
  function zone(id){
    const list=manifest.zones[id];
    if(!list)throw Error('Unknown biome '+id);
    return list.map(asset);
  }
  return {asset,zone};
}

/** Apply a blueprint or clothing attachment in the right-handed glTF frame. */
export function assembleCabin(B,scene,blueprint,instantiate){
  const root=new B.TransformNode(blueprint.id,scene);
  try{
    for(const piece of blueprint.parts){
      const child=instantiate(piece.model);
      child.parent=root;
      child.position.set(...piece.position);
      child.rotationQuaternion=null;
      child.rotation.set(0,piece.yaw,0);
      if(piece.scale)child.scaling.set(...piece.scale);
    }
    return root;
  }catch(error){root.dispose();throw error;}
}
export function attachGarment(characterRoot,characterId,garmentRoot,garment){
  const name=characterId+'-'+garment.socket;
  const target=characterRoot.getDescendants().find(node=>node.name===name);
  if(!target)throw Error('Missing character attachment '+name);
  garmentRoot.parent=target;
  garmentRoot.position.set(...garment.offset);
  garmentRoot.rotationQuaternion=null;
  garmentRoot.rotation.set(0,0,0);
}
export function dyeGarment(B,root,color){
  for(const mesh of root.getChildMeshes()){
    const kind=B.VertexBuffer.ColorKind;
    if(!mesh.isVerticesDataPresent(kind))continue;
    mesh.makeGeometryUnique();
    const count=mesh.getTotalVertices(), values=new Float32Array(count*4);
    for(let i=0;i<count;i++)values.set([color.r,color.g,color.b,1],i*4);
    mesh.setVerticesData(kind,values,true,4);
  }
}
