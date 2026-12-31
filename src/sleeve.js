// One sprung rim per bell sleeve, in the costume's centimetre frame. The
// outer shell, ribbon and lace sample the same field at shared corners.
function makeSleeves(api,frame,arms){
  const {T}=api, {sin,cos,PI,atan2,floor,min,max,ceil,sqrt,exp,abs}=Math
  const N=24, turn=2*PI/N, inverse=new T.Matrix4()
  const X=new Float32Array(N),Z=new Float32Array(N)
  for(let i=0;i<N;i++){X[i]=sin(i*turn);Z[i]=cos(i*turn)}
  // Only baked surfaces directly under the forearm are cloth. In
  // particular the wrist joint, articulated fingers and grip stay rigid.
  function bind(mesh){
    const geo=mesh.geometry,pos=geo.attributes.position
    const rest=pos.array.slice(),n=pos.count
    const index=new Uint8Array(n),weight=new Float32Array(n*2)
    for(let i=0;i<n;i++){
      const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2]
      const u=min(1,max(0,(-y-3)/20))
      const a=atan2(x,z)/turn+N,j=floor(a),f=a-j
      const w=u*u*(2-u)
      index[i]=(j%N)*3
      weight[i*2]=(1-f)*w;weight[i*2+1]=f*w
    }
    pos.setUsage(T.DynamicDrawUsage)
    if(!geo.boundingSphere)geo.computeBoundingSphere()
    geo.boundingSphere.radius+=7
    return {pos,rest,index,weight}
  }
  function cloth(arm,side){
    const lower=arm.lower,meshes=[]
    for(const child of lower.children)if(child.isMesh&&
      (child.material.name==='Wool'||child.material.name==='Silk'))meshes.push(bind(child))
    const bone=new T.Matrix4(),prev=new T.Matrix4()
    const delta=new Float32Array(3*N),velocity=new Float32Array(3*N)
    const rim=new Float32Array(3*(N+1))
    let live=false,lastTime=0
    return function simulate(s,dt,steps){
      if((s.cut||s.t<lastTime)&&!s.study)live=false
      lastTime=s.t
      if(s.study){
        if(!live)return
        for(let i=0;i<meshes.length;i++){
          const {rest,pos}=meshes[i]
          pos.array.set(rest);pos.needsUpdate=true
        }
        live=false
        return
      }
      if(live&&dt===0)return
      lower.updateWorldMatrix(true,false)
      bone.multiplyMatrices(inverse,lower.matrixWorld)
      const m=bone.elements,last=prev.elements,h=dt/steps
      const {t=0,charge=0,raise=0,push=0,hover=0,drive=0,lean=0,dash=0,wind=0,
        direction=0,spin=0,grip,axis,jump=0,fall=0,land=0}=s
      const gust=1.1*drive+2.5*dash+1.35*push
      const lift=charge*.98+raise*.5+hover*.37+jump*(fall*1.65-.6)+.97*land,swirl=max(-1,min(1,spin*.1))
      const breeze=wind*(.31+.49*charge)+.87*lean+side*(.34*lift+.58*push)
      const force=gust*max(-1,min(1,direction*4))+.54*wind
      const k=245+charge*84,decay=exp(-17*h)
      const w=frame.matrixWorld.elements,unit=1/sqrt(w[1]*w[1]+w[5]*w[5]+w[9]*w[9])
      const gx=-w[1]*unit,gy=-w[5]*unit,gz=-w[9]*unit
      for(let i=0;i<N;i++){
        const x=X[i],z=Z[i],j=i*3
        const rx=x*m[0]+z*m[8],ry=x*m[1]+z*m[9],rz=x*m[2]+z*m[10]
        const px=m[12]-21*m[4]+9.4*rx,py=m[13]-21*m[5]+9.4*ry,pz=m[14]-21*m[6]+9.4*rz
        // The lower pleats carry more weight. The upper edge hangs off
        // the forearm. Air rolls around the rim as the shaft spins.
        const sag=2.65+1.32*(rx*gx+ry*gy+rz*gz)
        const flutter=(.07+.38*lift+.34*push+.18*abs(swirl))*sin(3*i*turn+side*t*10)
        const twist=(side>0?.95:.24)*swirl
        let ax=gx*sag+breeze+flutter*rx+twist*(z*m[0]-x*m[8])
        let ay=gy*sag+lift+flutter*ry+twist*(z*m[1]-x*m[9])
        let az=gz*sag+force+flutter*rz+twist*(z*m[2]-x*m[10])
        // Bounded contact with the umbrella at the right cuff only.
        if(side>0&&axis&&grip){
          const u=px-grip.x,v=py-grip.y,q=pz-grip.z
          const a=u*axis.x+v*axis.y+q*axis.z
          const dx=u-a*axis.x,dy=v-a*axis.y,dz=q-a*axis.z
          const d=sqrt(dx*dx+dy*dy+dz*dz+1)
          if(d<4.5){
            const f=(4.5-d)*.58/d
            ax+=dx*f;ay+=dy*f;az+=dz*f
          }
        }
        if(!live){
          delta[j]=ax;delta[j+1]=ay;delta[j+2]=az
          velocity[j]=velocity[j+1]=velocity[j+2]=0
        }else{
          // Carry a fraction of the previous anchor position through
          // the motion. Substeps limit the spring under long frames.
          const dx=last[12]-21*last[4]+9.4*(x*last[0]+z*last[8])-px
          const dy=last[13]-21*last[5]+9.4*(x*last[1]+z*last[9])-py
          const dz=last[14]-21*last[6]+9.4*(x*last[2]+z*last[10])-pz
          const drag=.22/(steps*sqrt(1+(dx*dx+dy*dy+dz*dz)/196))
          for(let p=0;p<steps;p++){
            for(let a=0;a<3;a++){
              const l=j+a,target=a===0?ax:a===1?ay:az
              delta[l]+=drag*(a===0?dx:a===1?dy:dz)
              velocity[l]=(velocity[l]+(target-delta[l])*k*h)*decay
              delta[l]+=velocity[l]*h
            }
          }
        }
        // Project back onto the sleeve. Limit sag so the opening cannot
        // collapse over the fingers, even on an abrupt pose change.
        const dx=delta[j],dy=delta[j+1],dz=delta[j+2]
        const u=m[0]*dx+m[1]*dy+m[2]*dz,v=m[4]*dx+m[5]*dy+m[6]*dz,q=m[8]*dx+m[9]*dy+m[10]*dz
        const f=1/sqrt(1+(u*u+q*q)/24)
        // A quick change of elbow pole can roll the local axes faster
        // than the spring moves. Limit that last bit of cloth travel
        // in cuff space, leaving the wrist and handle exactly in sync.
        const a=u*f-rim[j],b=v*(v<0?.27:.58)/sqrt(1+v*v/23)-rim[j+1],c=q*f-rim[j+2]
        const take=live?min(1,96*dt/sqrt(a*a+b*b+c*c+.000001)):1
        rim[j]+=a*take;rim[j+1]+=b*take;rim[j+2]+=c*take
      }
      prev.copy(bone);live=true
      rim[N*3]=rim[0];rim[N*3+1]=rim[1];rim[N*3+2]=rim[2]
      for(let l=0;l<meshes.length;l++){
        const {pos,rest,index,weight}=meshes[l],p=pos.array
        for(let i=0;i<index.length;i++){
          const a=weight[2*i],b=weight[2*i+1],j=index[i],k=3*i
          if(a+b===0)continue
          p[k]=rest[k]+a*rim[j]+b*rim[j+3]
          p[k+1]=rest[k+1]+a*rim[j+1]+b*rim[j+4]
          p[k+2]=rest[k+2]+a*rim[j+2]+b*rim[j+5]
        }
        pos.needsUpdate=true
      }
    }
  }
  const left=cloth(arms[0],-1),right=cloth(arms[1],1)
  return function flutter(s){
    const dt=max(0,min(s.dt||0,1/12)),steps=max(1,ceil(dt*120))
    frame.updateWorldMatrix(true,false)
    inverse.copy(frame.matrixWorld).invert()
    left(s,dt,steps);right(s,dt,steps)
  }
}
