// An eight-facet blossom spray for close views. Supply the crown's local
// centre as detail to join its stem to a branch, or true for a short spur.
function sakuraSpray(x,y,z,w,h,col,m=16,a=0,b=0,c=0,detail=false){
 if(m!==16||!detail||w<=0||h<=0)return card(x,y,z,w,h,col,m,a,b,c);
 const [X,Y,N]=axes(a,b,c),p=[x,y,z],d=bucket(x,z,m),
  random=rng((x*431419+y*613909+z*278981+a*84053+c*151363)|0),
  size=Math.min(w,h),bow=size*(.17+.11*random()),fall=size*(.074+.062*random()),
  left=random()-.5,uv=[[0,0],[.5,0],[1,0],[1,.5],[1,1],[.5,1],[0,1],[0,.5],[.5,.5]],
  positions=[],normals=uv.map(()=>[0,0,0]);
 // Corners curl further back than the lobes. Sag is in world Y, even
 // when the blossom texture is rotated freely around its normal.
 for(let i=0;i<9;i++){
  const u=uv[i][0]-.5,v=uv[i][1]-.5,r=4*(u*u+v*v),
   scale=1+(random()-.5)*.15-(r===2?.076:0),
   depth=bow*(.62-.69*r+u*left+(random()-.5)*.40),
   q=add(p,add(mul(X,w*(u*scale+.034*sin(i*3+c))),mul(Y,h*(v*scale+.035*cos(i*4+a)))));
  q[1]-=fall*(r*.54+.33*random()+u*left);
  positions.push(add(q,mul(N,depth)))
 }
 // Store position, normal and UV once per joint, including the closing
 // edge. Adjacent facets then receive identical vertex wind deformation.
 const centre=positions[8];
 for(let i=0;i<8;i++){
  let j=(i+1)%8,n=cross(sub(positions[i],centre),sub(positions[j],centre));
  for(let k of [i,j,8])normals[k]=add(normals[k],n)
 }
 for(let i=0;i<9;i++)normals[i]=unit(normals[i]);
 for(let i=0;i<8;i++)for(let k of [8,i,(i+1)%8])
  d.v(positions[k],normals[k],uv[k][0],uv[k][1],col,m);
 // Tapered, forked spur. Both tips penetrate the spray beneath its petals.
 const root=Array.isArray(detail)?detail:sub(sub(p,mul(N,size*.4)),[0,size*.22,0]),
  elbow=add(add(root,mul(sub(centre,root),.65)),[0,-size*.083,0]),
  dir=unit(sub(elbow,root)),side=unit(cross(dir,abs(dir[1])<.97?[0,1,0]:[1,0,0])),
  radius=Math.min(.016,size*.013);
 for(let axis of [side,cross(side,dir)]){
  let t=mul(axis,radius);
  tri(add(root,t),sub(root,t),add(elbow,mul(dir,radius*2)),0x634339,12)
 }
 for(let i of [3,7]){
  let tip=add(centre,mul(sub(positions[i],centre),.43+.2*random())),
   t=mul(unit(cross(sub(tip,elbow),N)),radius*.63);
  tri(add(elbow,t),sub(elbow,t),tip,0x76503d,12)
 }
}
