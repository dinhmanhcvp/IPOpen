import numpy_financial as npf, itertools, json
Y=[2027,2028,2029,2030,2031]
def run(price=338000, raw_self=170000, raw_buy=260000, util_mult=1.0, verbose=False):
    vol=[96, 540*.6*util_mult, 540*.8*util_mult, 540*.9*util_mult, 540*.9*util_mult]  # tấn
    ss=[.5,.5,.6,.6,.6]; loss=.18; waste=3900
    otherv=[47000,13960,13960,13960,13960]  # pilot: phí gia công 45k + 2k
    fixed=[1800,3840,3840,3840,3840]          # triệu
    st_capex=[1500,1000,1000,0,0]; plant=[25000,0,0,0,0]
    dep_plant=[0,2500,2500,2500,2500]
    dep_st=[]; 
    for i in range(5): dep_st.append(sum(st_capex[:i+1])/5)
    R=[];wc_prev=0;cf=[]
    for i in range(5):
        q=vol[i]*1000  # kg
        raw=(1-ss[i])*raw_buy+ss[i]*raw_self
        vck=raw*(1+loss)+otherv[i]
        rev=q*(price+waste)/1e6; vc=q*vck/1e6
        gp=rev-vc; ebitda=gp-fixed[i]; dep=dep_plant[i]+dep_st[i]
        ebit=ebitda-dep; tax=max(0,ebit)*.2; ni=ebit-tax
        wc=vc/12*1.5; dwc=wc-wc_prev; wc_prev=wc
        capex=st_capex[i]+plant[i]
        fcf=ni+dep-dwc-capex
        cf.append(fcf)
        R.append(dict(y=Y[i],t=vol[i],rev=rev,vc=vc,vck=vck,gp=gp,fixed=fixed[i],ebitda=ebitda,dep=dep,ebit=ebit,tax=tax,ni=ni,wc=wc,dwc=dwc,capex=capex,fcf=fcf))
    cum=list(itertools.accumulate(cf))
    # payback measured from start 2027 (year-end flows)
    pb=None
    for i,c in enumerate(cum):
        if c>=0: pb=i+ (-(cum[i-1]))/cf[i] if i>0 else 0; break
    irr=npf.irr(cf+[0]) if False else npf.irr(cf)
    npv=npf.npv(.12,[0]+cf)  # flows at year ends
    # terminal not included
    if verbose:
        for r in R: print({k:(round(v) if isinstance(v,float) else v) for k,v in r.items()})
        print('cum',[round(c) for c in cum])
    return R,cf,cum,irr,npv,pb
R,cf,cum,irr,npv,pb=run(verbose=True)
print('IRR %.1f%% NPV12 %.0f PB %s mincum %.0f'%(irr*100,npv,pb,min(cum)))
for nm,kw in [('giá-5',dict(price=321100)),('giá-10',dict(price=304200)),('raw200',dict(raw_self=200000)),('xấu',dict(price=321100,raw_self=200000)),('cs80',dict(util_mult=.8)),('raw buy+5',dict(raw_buy=273000)),('chỉ mua (raw_self=260)',dict(raw_self=260000))]:
    R2,c2,cu2,i2,n2,p2=run(**kw); print(nm,'IRR %.1f NPV %.0f PB %s LN2031 %.0f'%(i2*100 if i2==i2 else -99,n2,p2 and round(p2,2),R2[-1]['ni']))
