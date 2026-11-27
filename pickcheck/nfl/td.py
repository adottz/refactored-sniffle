#!/usr/bin/env python3
"""
NFL ANYTIME-TD ENGINE v1  (built Sept 28, 2026 for Betting System v3.1)
-----------------------------------------------------------------------
Model:  P(player scores >= 1 TD) = 1 - exp(-lambda)
        lambda = team_implied_points * (a*RZ10_share + b*USAGE_share + c*PRIOR_TD_share + d)
  USAGE_share  = player's share of team rush attempts + targets, this season, blended with last season:
                 w = team_plays_so_far / (team_plays_so_far + Kall*m), m = 0.5 if new team else 1
  RZ10_share   = same idea for plays inside the 10 (K10)
  PRIOR_TD     = player's share of his team's offensive TDs last season (x0.5 if he changed teams)
QB model: same form with QB rush share of team runs, inside-10 rush share, last season's TDs per start,
          then recalibrated (Platt) on walk-forward predictions because raw output under-rates heavy-rushing QBs.
Rushing-TD-only odds: P = 1 - exp(-lambda * rush_fraction), rush_fraction = player's runs / (runs + targets).
Validation: walk-forward 2022-2025 (train on all earlier seasons, test on the next).
Data: nflverse play-by-play + schedules (public, GitHub releases). Lines = nflverse closing/current spread & total.
Needs:  Python 3.10+ with pandas, pyarrow and scipy  (pip install pandas pyarrow scipy)
Usage:  python3 td_engine.py --season 2026 --week 4      -> writes td_board_2026_w4.csv
        python3 td_engine.py --validate                   -> walk-forward check on 2022-2025
First run downloads about 200 MB of nflverse play-by-play into ./nfl_data.
"""
import argparse, os, json, urllib.request, numpy as np, pandas as pd
from scipy.optimize import minimize
BASE="https://github.com/nflverse/nflverse-data/releases/download"
COLS=["season","week","season_type","game_id","posteam","play_type","yardline_100","rusher_player_id","rusher_player_name",
      "receiver_player_id","receiver_player_name","passer_player_id","passer_player_name","td_player_id","td_team",
      "pass_touchdown","rush_touchdown","two_point_attempt"]
def fetch(path,url):
    if not os.path.exists(path): urllib.request.urlretrieve(url,path)
def load(first,last,datadir):
    os.makedirs(datadir,exist_ok=True)
    fetch(f"{datadir}/games.csv",f"{BASE}/schedules/games.csv")
    out=[]
    for y in range(first,last+1):
        p=f"{datadir}/pbp_{y}.parquet"; fetch(p,f"{BASE}/pbp/play_by_play_{y}.parquet")
        out.append(pd.read_parquet(p,columns=COLS))
    d=pd.concat(out,ignore_index=True)
    d=d[(d.season_type=="REG")&(d.two_point_attempt!=1)]
    g=pd.read_csv(f"{datadir}/games.csv"); g=g[g.game_type=="REG"].copy()
    g["home_imp"]=g.total_line/2+g.spread_line/2; g["away_imp"]=g.total_line/2-g.spread_line/2
    return d,g
def team_imp(g):
    h=g[["game_id","season","week","home_team","away_team","home_imp"]].rename(columns={"home_team":"team","away_team":"opp","home_imp":"imp"})
    a=g[["game_id","season","week","away_team","home_team","away_imp"]].rename(columns={"away_team":"team","home_team":"opp","away_imp":"imp"})
    return pd.concat([h,a],ignore_index=True)
# ------------------------------------------------------------------ skill players (non-QB)
def skill_tables(d):
    pa=d[(d.play_type=="pass")&d.passer_player_id.notna()].groupby(["season","passer_player_id"]).size()
    qbset=set((s,p) for (s,p),n in pa.items() if n>=50)
    run=d[(d.play_type=="run")&d.rusher_player_id.notna()][["season","week","game_id","posteam","rusher_player_id","rusher_player_name","yardline_100"]]
    run.columns=["season","week","game_id","team","pid","name","yl"]; run["rush"]=1; run["tgt"]=0
    tgt=d[(d.play_type=="pass")&d.receiver_player_id.notna()][["season","week","game_id","posteam","receiver_player_id","receiver_player_name","yardline_100"]]
    tgt.columns=["season","week","game_id","team","pid","name","yl"]; tgt["rush"]=0; tgt["tgt"]=1
    o=pd.concat([run,tgt],ignore_index=True); o["opp"]=1; o["opp10"]=(o.yl<=10).astype(int)
    pg=o.groupby(["season","week","game_id","team","pid"]).agg(name=("name","first"),opp=("opp","sum"),opp10=("opp10","sum"),rush=("rush","sum"),tgt=("tgt","sum")).reset_index()
    td=d[((d.rush_touchdown==1)|(d.pass_touchdown==1))&d.td_player_id.notna()&(d.td_team==d.posteam)]
    tdp=td.groupby(["season","week","game_id","posteam","td_player_id"]).size().rename("td").reset_index().rename(columns={"posteam":"team","td_player_id":"pid"})
    pg=pg.merge(tdp,on=["season","week","game_id","team","pid"],how="left"); pg["td"]=pg.td.fillna(0)
    tg=pg.groupby(["season","week","game_id","team"]).agg(T_opp=("opp","sum"),T_opp10=("opp10","sum")).reset_index()
    ttd=td.groupby(["season","week","game_id","posteam"]).size().rename("T_td").reset_index().rename(columns={"posteam":"team"})
    tg=tg.merge(ttd,on=["season","week","game_id","team"],how="left"); tg["T_td"]=tg.T_td.fillna(0)
    pg["is_qb"]=[(s,p) in qbset for s,p in zip(pg.season,pg.pid)]
    return pg,tg
def priors(pg,tg):
    ps=pg.groupby(["season","team","pid"]).agg(opp=("opp","sum"),opp10=("opp10","sum"),td=("td","sum")).reset_index()
    ts=tg.groupby(["season","team"]).agg(T_opp=("T_opp","sum"),T_opp10=("T_opp10","sum"),T_td=("T_td","sum")).reset_index()
    ps=ps.merge(ts,on=["season","team"])
    ps["p_sh"]=ps.opp/ps.T_opp; ps["p_sh10"]=ps.opp10/ps.T_opp10; ps["p_tdsh"]=ps.td/ps.T_td.replace(0,np.nan)
    ps=ps.sort_values("opp",ascending=False).drop_duplicates(["season","pid"])
    ps=ps[["season","pid","team","p_sh","p_sh10","p_tdsh","opp"]].rename(columns={"team":"p_team","opp":"p_opp"})
    ps["season"]=ps.season+1
    return ps
def features_before(pg,tg,ps,season,week):
    """features for every player-team using games strictly before `week` of `season`"""
    cur=pg[(pg.season==season)&(pg.week<week)]
    pc=cur.groupby(["team","pid"]).agg(name=("name","last"),cum_opp=("opp","sum"),cum_opp10=("opp10","sum"),cum_rush=("rush","sum"),cum_td=("td","sum"),is_qb=("is_qb","max"),last_week=("week","max")).reset_index()
    tc=tg[(tg.season==season)&(tg.week<week)].groupby("team").agg(cum_T_opp=("T_opp","sum"),cum_T_opp10=("T_opp10","sum"),team_games=("game_id","nunique")).reset_index()
    X=pc.merge(tc,on="team",how="left"); X["season"]=season; X["week"]=week
    X=X.merge(ps,on=["season","pid"],how="left")
    for c in ["p_sh","p_sh10","p_tdsh","p_opp"]: X[c]=X[c].fillna(0)
    X["new_team"]=X.p_team.isna()|(X.p_team!=X.team)
    X["c_sh"]=X.cum_opp/X.cum_T_opp; X["c_sh10"]=(X.cum_opp10/X.cum_T_opp10.replace(0,np.nan)).fillna(0)
    X["rushfrac"]=X.cum_rush/X.cum_opp
    return X
def design(df,K10,Kall,mnew):
    pw=np.where(df.new_team,mnew,1.0)
    w10=df.cum_T_opp10/(df.cum_T_opp10+K10*pw); wall=df.cum_T_opp/(df.cum_T_opp+Kall*pw)
    return np.c_[w10*df.c_sh10+(1-w10)*df.p_sh10, wall*df.c_sh+(1-wall)*df.p_sh, df.p_tdsh*pw, np.ones(len(df))]
def nll(lt,X,imp,y):
    th=np.exp(lt); l=np.clip(imp*(X@th),1e-9,None); p=np.clip(1-np.exp(-l),1e-9,1-1e-9)
    return -np.mean(y*np.log(p)+(1-y)*np.log(1-p))
def fit(X,imp,y,init):
    r=minimize(nll,np.log(init),args=(X,imp,y),method="L-BFGS-B"); return np.exp(r.x)
def training_rows(pg,tg,ps,imp,seasons):
    """one row per player-game for weeks>=3 where the player had >=1 play, features from earlier weeks"""
    rows=[]
    for s in seasons:
        for w in range(3,19):
            X=features_before(pg,tg,ps,s,w)
            y=pg[(pg.season==s)&(pg.week==w)][["team","pid","td"]]
            Z=X.merge(y,on=["team","pid"])            # played (had >=1 opp) in week w
            rows.append(Z)
    R=pd.concat(rows,ignore_index=True)
    R=R.merge(imp[["season","week","team","imp"]],on=["season","week","team"],how="left")
    R=R[(~R.is_qb)&R.imp.notna()&((R.cum_opp>=1)|(R.p_opp>=10))]
    R["scored"]=(R.td>0).astype(int)
    return R
# ------------------------------------------------------------------ QBs
def qb_tables(d,imp):
    td=d[((d.rush_touchdown==1)|(d.pass_touchdown==1))&d.td_player_id.notna()&(d.td_team==d.posteam)]
    pas=d[(d.play_type=="pass")&d.passer_player_id.notna()].groupby(["season","week","game_id","posteam","passer_player_id"]).agg(att=("play_type","size"),name=("passer_player_name","first")).reset_index()
    st=pas[pas.att>=10].rename(columns={"posteam":"team","passer_player_id":"pid"})
    runs=d[(d.play_type=="run")&d.rusher_player_id.notna()]
    qr=runs.groupby(["season","week","game_id","posteam","rusher_player_id"]).agg(r=("play_type","size"),r10=("yardline_100",lambda s:(s<=10).sum())).reset_index().rename(columns={"posteam":"team","rusher_player_id":"pid"})
    tr=runs.groupby(["season","week","game_id","posteam"]).agg(T_r=("play_type","size"),T_r10=("yardline_100",lambda s:(s<=10).sum())).reset_index().rename(columns={"posteam":"team"})
    qtd=td.groupby(["season","week","game_id","posteam","td_player_id"]).size().rename("td").reset_index().rename(columns={"posteam":"team","td_player_id":"pid"})
    Q=st.merge(qr,on=["season","week","game_id","team","pid"],how="left").merge(tr,on=["season","week","game_id","team"],how="left").merge(qtd,on=["season","week","game_id","team","pid"],how="left")
    Q[["r","r10","T_r","T_r10","td"]]=Q[["r","r10","T_r","T_r10","td"]].fillna(0)
    P=Q.groupby(["season","pid"]).agg(r=("r","sum"),r10=("r10","sum"),T_r=("T_r","sum"),T_r10=("T_r10","sum"),td=("td","sum"),n=("att","size")).reset_index()
    P["p_rsh"]=P.r/P.T_r; P["p_r10sh"]=(P.r10/P.T_r10.replace(0,np.nan)).fillna(0); P["p_tdpg"]=P.td/P.n; P["season"]=P.season+1
    return Q,P[["season","pid","p_rsh","p_r10sh","p_tdpg"]]
def qb_before(Q,P,season,week):
    c=Q[(Q.season==season)&(Q.week<week)].groupby("pid").agg(name=("name","last"),team=("team","last"),cum_r=("r","sum"),cum_r10=("r10","sum"),cum_T_r=("T_r","sum"),cum_T_r10=("T_r10","sum"),starts=("att","size"),last_week=("week","max")).reset_index()
    c["season"]=season; c["week"]=week
    c=c.merge(P,on=["season","pid"],how="left").fillna({"p_rsh":0,"p_r10sh":0,"p_tdpg":0})
    return c
def qb_design(df,K=40):
    w=df.cum_T_r/(df.cum_T_r+K); rsh=w*(df.cum_r/df.cum_T_r.replace(0,np.nan)).fillna(0)+(1-w)*df.p_rsh
    w10=df.cum_T_r10/(df.cum_T_r10+K/4); r10=w10*(df.cum_r10/df.cum_T_r10.replace(0,np.nan)).fillna(0)+(1-w10)*df.p_r10sh
    return np.c_[rsh,r10,df.p_tdpg,np.ones(len(df))]
def qb_training(Q,P,imp,seasons):
    rows=[]
    for s in seasons:
        for w in range(3,19):
            X=qb_before(Q,P,s,w).drop(columns=["team"])
            y=Q[(Q.season==s)&(Q.week==w)][["pid","team","td"]]
            rows.append(X.merge(y,on="pid"))
    R=pd.concat(rows,ignore_index=True).merge(imp[["season","week","team","imp"]],on=["season","week","team"],how="left")
    R=R[R.imp.notna()]; R["scored"]=(R.td>0).astype(int); return R
def platt(p,y):
    z=np.log(np.clip(p,1e-6,1-1e-6)/np.clip(1-p,1e-6,1)); A=np.c_[z,np.ones(len(z))]
    def f(b): q=1/(1+np.exp(-(A@b))); q=np.clip(q,1e-9,1-1e-9); return -np.mean(y*np.log(q)+(1-y)*np.log(1-q))
    return minimize(f,np.array([1.0,0.0]),method="BFGS").x
def american(p):
    p=np.clip(p,1e-6,1-1e-6); dec=1/p
    return np.where(dec>=2,np.round((dec-1)*100),np.round(-100/(dec-1))).astype(int)
# ------------------------------------------------------------------ main
if __name__=="__main__":
    ap=argparse.ArgumentParser(); ap.add_argument("--season",type=int,default=2026); ap.add_argument("--week",type=int,default=4)
    ap.add_argument("--data",default="nfl_data"); ap.add_argument("--first",type=int,default=2016); ap.add_argument("--validate",action="store_true")
    a=ap.parse_args(); S,W=a.season,a.week
    if a.validate:
        d,g=load(a.first,2025,a.data); imp=team_imp(g); pg,tg=skill_tables(d); ps=priors(pg,tg)
        R=training_rows(pg,tg,ps,imp,list(range(a.first+1,2026)))
        out=[]
        for s in range(2022,2026):
            tr=R[R.season<s]; te=R[R.season==s]
            t=fit(design(tr,20,25,0.5),tr.imp.values,tr.scored.values,[0.01,0.01,0.005,0.0005])
            p=1-np.exp(-te.imp.values*(design(te,20,25,0.5)@t))
            out.append(te.assign(p=p))
        O=pd.concat(out); y=O.scored.values
        print("walk-forward 2022-2025 Brier:",round(np.mean((O.p-y)**2),5),"flat:",round(np.mean((R[R.season<2022].scored.mean()-y)**2),5),"n=",len(O))
        O["bin"]=pd.cut(O.p,[0,.1,.2,.3,.4,.5,.6,1])
        print(O.groupby("bin",observed=True).agg(n=("scored","size"),predicted=("p","mean"),actual=("scored","mean")).round(3).to_string())
        raise SystemExit
    d,g=load(a.first,S,a.data); imp=team_imp(g)
    pg,tg=skill_tables(d); ps=priors(pg,tg)
    K10,Kall,mnew=20,25,0.5                                        # tuned on 2017-2021 (grid search, see doc)
    train_seasons=list(range(a.first+1,S))
    R=training_rows(pg,tg,ps,imp,train_seasons)
    th=fit(design(R,K10,Kall,mnew),R.imp.values,R.scored.values,[0.01,0.01,0.005,0.0005])
    Q,P=qb_tables(d,imp); QR=qb_training(Q,P,imp,train_seasons)
    thq=fit(qb_design(QR),QR.imp.values,QR.scored.values,[0.01,0.01,0.01,0.0005])
    # Platt recalibration for QBs using walk-forward predictions on the last 4 training seasons
    wf=[]
    for s in train_seasons[-4:]:
        tr=QR[QR.season<s]; te=QR[QR.season==s]
        t=fit(qb_design(tr),tr.imp.values,tr.scored.values,[0.01,0.01,0.01,0.0005])
        wf.append(pd.DataFrame(dict(p=1-np.exp(-te.imp.values*(qb_design(te)@t)),y=te.scored.values)))
    wf=pd.concat(wf); pb=platt(wf.p.values,wf.y.values)
    info=dict(season=S,week=W,skill_theta=list(th),qb_theta=list(thq),qb_platt=list(pb),K10=K10,Kall=Kall,mnew=mnew,
              train_rows=len(R),qb_train_rows=len(QR))
    json.dump(info,open(f"td_engine_fit_{S}_w{W}.json","w"),indent=1)
    # ---- board for (S, W)
    X=features_before(pg,tg,ps,S,W)
    X=X.merge(imp[(imp.season==S)&(imp.week==W)][["team","opp","imp"]],on="team",how="inner")
    # anyone who threw 10+ passes this season or was a QB last season is handled by the QB model, not here
    passers=d[(d.season.isin([S,S-1]))&(d.play_type=="pass")&d.passer_player_id.notna()].groupby(["season","passer_player_id"]).size()
    qb_ids=set(p for (s,p),n in passers.items() if (s==S and n>=10) or (s==S-1 and n>=50))
    X=X[(~X.is_qb)&(~X.pid.isin(qb_ids))&(X.cum_opp>=5)]
    X=X.sort_values("last_week").drop_duplicates("pid",keep="last")
    team_last=tg[(tg.season==S)&(tg.week<W)].groupby("team").week.max()
    X["missed_last_game"]=X.last_week<X.team.map(team_last)
    lam=X.imp.values*(design(X,K10,Kall,mnew)@th)
    X["p_atd"]=1-np.exp(-lam); X["p_rush_td"]=1-np.exp(-lam*X.rushfrac.values)
    X["pos"]=np.where(X.rushfrac>=0.5,"RB","WR/TE")
    qb=qb_before(Q,P,S,W).merge(imp[(imp.season==S)&(imp.week==W)][["team","opp","imp"]],on="team",how="inner")
    qb=qb.sort_values("last_week").drop_duplicates("team",keep="last")   # each team's most recent starter
    raw=1-np.exp(-qb.imp.values*(qb_design(qb)@thq)); z=np.log(raw/(1-raw)); qb["p_atd"]=1/(1+np.exp(-(pb[0]*z+pb[1]))); qb["p_rush_td"]=qb.p_atd; qb["pos"]="QB"
    qb["c_sh"]=np.nan; qb["c_sh10"]=np.nan; qb["p_tdsh"]=np.nan; qb["new_team"]=False
    qb["missed_last_game"]=qb.last_week<qb.team.map(tg[(tg.season==S)&(tg.week<W)].groupby("team").week.max())
    keep=["name","team","opp","imp","pos","c_sh","c_sh10","p_tdsh","new_team","missed_last_game","p_atd","p_rush_td"]
    B=pd.concat([X[keep],qb[keep]],ignore_index=True)
    B["fair_atd"]=american(B.p_atd.values); B["fair_rush_td"]=np.where(B.pos.isin(["RB","QB"]),american(B.p_rush_td.values),0)
    B=B.sort_values("p_atd",ascending=False)
    B.to_csv(f"td_board_{S}_w{W}.csv",index=False)
    print(json.dumps(info,indent=1)); print(B.head(40).round(3).to_string())
