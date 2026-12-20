const keys='SrRgGmMPdDnN', names='Sa re Re ga Ga Ma Ma♯ Pa dha Dha ni Ni'.split(' '), western='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
// Explicit register for display. Matching is relative to Sa across octaves.
const profiles=[
["Jaunpuri", "SRmPdn^S", "^SndPmgRS", "mPd Pdn ndP Pmg", "dg", "asavari", "jaunpuri"],
["Rageshri", ".D.nSGmDn^S", "^SnDmGmRS", "DnS SGm GmD DnD mGR", "Gm", "bageshree", "rageshri"],
["Ramkali", "SrGmPdN^S", "^SNdPMndPmGrS", "GmP dPM Mnd dPm mGr", "PS", "bhairav", "ramkali"],
["Gunkali", "SrmPd^S", "^SdPmrS", "rmP PdS dPm mrS", "rd", "bhairav", "gunkali"],
["Dhani", ".nSgmPn^S", "^SnPmgS", "nSg gmP PnP mgS", "gP", "bhimpalasi", "dhani"],
["Patdeep", ".NSgmPN^S", "^SNDPmgRS", "NSg gmP PNS NDP PgR", "PS", "bhimpalasi", "patdeep"],
["Hemant", "SGmDN^S", "^SNDmGRS", "SGm mDN NDm GmG mGR", "Gm", "bhinnashadaj", "hemant"],
["Bhinnashadja", "SGmDN^S", "^SNDmGS", "SGm GmD DNS NDm mGS", "Gm", "bhinnashadaj", "bhinna-shadja"],
["Shuddha Kalyan", "SRGPD^S", "^SNDPMGRS", "GRS PGR NDP PMG RGP", "GP", "bhoopali", "shuddha-kalyan"],
["Jait Kalyan", "SRGPD^S", "^SDPGPRS", "SGP PDG DGP PSP DPG", "PS", "bhoopali", "jait-kalyan"],
["Alhaiya Bilawal", "SRGPDN^S", "^SNDnDPmGmRS", "GPD DnD nDP GmR RGP", "DG", "bilawal", "alhaiya-bilawal"],
["Charukeshi", "SRGmPdn^S", "^SndPmGRS", "RGm mPd Pdn ndP mGR", "GP", "charukeshi", "charukeshi"],
["Jaijaivanti", "SRGmPN^S", "^SnDPmGRgRS", "RGm RgR RnD RPm mGR", "RP", "des", "jaijaiwanti"],
["Jog", ".nSGmPn^S", "^SnPmGmgS", "GmP PnP nPm mgS gSG", "mS", "jog", "jog"],
["Jogkauns", "SGmPdN^S", "^SNdPmGmgS", "SGm GmP mPd NdP mgS", "mS", "jog", "jogkauns"],
["Pilu", ".NSgmPn^S", "^SNdPmGgRS", "NSg gRS Snd Pmg gRN", "gN", "kafi", "pilu"],
["Barwa", "SRmPDN^S", "^SnDPmgRS", "RnD mPD PDg mgR gRm", "RP", "kafi", "barwa"],
["Shyam Kalyan", ".NSRMPN^S", "^SNDPMPDPGmPGmRS", "RMP DMP PGm GmR RNS", "RP", "kamod", "shyam-kalyan"],
["Kamod", "SRPMPDPND^S", "^SNDPMPDPGmPGmRS", "mRP MPD PDP GmP GmR", "RP", "kamod", "kamod"],
["Darbari Kanada", "SRgmPdn^S", "^SndnPmgmRS", "Rgm gmP dnP Pmg gmR ndn", "RP", "kanada", "darbari"],
["Adana", "SRmPn^S", "^SdnPmgmRS", "mPn nSn Sdn dnP gmR", "SP", "kanada", "adana"],
["Jhinjhoti", ".DSRmPD^S", "^SnDPmGRGS", "DSR RmG mGR RGS RnD", "GD", "khamaj", "jhinjhoti"],
["Tilang", ".NSGmPN^S", "^SN^SnPGmGS", "SGm mPN SnP PmG mGS", "GN", "khamaj", "tilang"],
["Lalit", ".NrGmMmdN^S", "^SNdMmGrS", "NrG GmM mMm MdN MGr", "mG", "lalitagouri", "lalit"],
["Miyan Malhar", "SmRmRPmPnDN^S", "^SDnPmPmgmRS", "RmR mRP nDN DnP gmR", "mS", "malhars", "miyan-ki-malhar"],
["Gaud Malhar", "SRGmGmRPmPDN^S", "^SDnDPGPmGmRm.NRS", "RGm GmG GRG mPm nDP", "mS", "malhars", "gaud-malhar"],
["Chandrakauns", "SgmdN^S", "^SNdmgS", "Sgm mdN Ndm dmg mgS", "mS", "malkauns", "chandrakauns"],
["Puriya", ".NrGMDN^S", "^SNDMGrS", "NrG GMG MDN NMG MGr", "GN", "marwa", "puriya"],
["Sohani", "SGMDN^S", "^S^r^SNDMGrS", "GMD MDN DNS SrS NDM", "DG", "marwa", "sohini"],
["Bibhas", "SrGPD^S", "^SDPGrS", "GPD DPG PGr PGP SDS", "DrP", "marwa", "bibhas"],
["Multani", ".NSgMPN^S", "^SNdPMgrS", "NSg gMP PMg MgS grS", "PS", "multani", "multani"],
["Madhuvanti", ".NSgMPN^S", "^SNDPMgRS", "NSg gMP PMg MgR gRS", "PS", "multani", "madhuvanti"],
["Nand", "SGmPDN^S", "^SNDMPGmDPRS", "GmD mDP DPR SGm GmP", "GS", "nand", "nand"],
["Gorakh Kalyan", ".nSRmDnD^S", "^SnDPmRS", "SRm RmR mDn DmR nDS", "mS", "narayani", "gorakh-kalyan"],
["Narayani", "SRmPD^S", "^SnDPmRS", "RmR mPn nDP DmP mRS", "RP", "narayani", "narayani"],
["Chhayanat", "SRGmPDN^S", "^SNDnDPMPRGmRS", "RGm mPR PRG GmR DnP", "PR", "nats", "chayanat"],
["Poorvi", "SrGMPdN^S", "^SNdPMGmGrS", "rGM MPd NdP GmG MGr", "GN", "poorvi", "poorvi"],
["Puriya Dhanashri", ".NrGMPdN^S", "^SNdPMGrS", "NrG GMP PdP MGr GrS", "PG", "poorvi", "puriya-dhanashree"],
["Basant", "SGMdN^S", "^SNdPMGmGrS", "GMd MdN NdP PMG mGr", "SP", "poorvi", "basant"],
["Madhmad Sarang", "SRmPn^S", "^SnPmRS", "nSR RmP PnP mRm mRS", "RP", "sarang", "madhumad-sarang"],
["Shuddha Sarang", "SRMPN^S", "^SNDPMmRS", "NSR RMP PNS PMm mRS", "RP", "sarang", "shuddha-sarang"],
["Brindavani Sarang", "SRmPN^S", "^SnPmRS", "NSR RmP PNS SnP mRS", "RP", "sarang", "sarang"],
["Bhupal Todi", "SrgPd^S", "^SdPgrS", "Srg rgP PdS dPg grS", "gd", "todi", "bhupali-todi"],
["Bilaskhani Todi", "SrgPd^S", "^SndmgrS", "rgP PdS ndm dmg rgr", "gd", "todi", "bilaskhani-todi"],
["Hameer", "SGmDN^S", "^SNDPMPGmRS", "GmN mND NDN DMP GmR", "DG", "hameer", "hameer"],
["Shree", "SrPMPN^S", "^S^rNdPMPdMGrGrS", "SrM rMP rPG MGr GrS", "rP", "shree", "shree"],
["Shankara", "SGPND^S", "^SNDPGPRGRS", "PGP NDS SNP GPR PRG", "PG", "shankara", "shankara"],
["Marubihag", ".NSGmPN^S", "^SNDPMGMGRS", "NSG GMP PMG GmG mGS", "GN", "marubihag", "maru-bihag"],
["Gaud Sarang", "SGRmGMPDN^S", "^SNDPMGmGRS", "GRm RmG GmG mGP PmG", "GD", "gaudsarang", "gaud-sarang"],
["Deshkar", "SRGPD^S", "^SDPGPDPGRS", "PGPD PDGP DGP DRS GPD", "PDS", "bhoopali", "deshkar"],
["Tilak Kamod", ".P.NSRGSRmPDN^S", "^SPDmGSRGS.N", "SRGS RGSN RPmG SPDm DmG PDN", "NGS", "des", "tilak-kamod"],
["Des", "SRmPN^S", "^SnDPmGRGS", "RmPN nDP PmGR DmGR RnD RGS", "RP", "des", "desh"],
["Bihag", ".NSGmPN^S", "^SNDPMGmGRS", "NSG GmG GmP PmG PMG", "GN", "bihag", "bihag"],
["Kedar", "SmPDPND^S", "^SNDPMPDPmPmRS", "SmP DmS SRSm PMm", "mS", "kedar", "kedar"],
["Yaman", ".NRGMDN^S", "^SNDPMGRS", "NRG RGM MDN MGR", "SRGPN", "kalyan", "yaman"],
["Bhupali", "SRGPD^S", "^SDPGRS", "DSR GRP PRG GRS PGR", "GS", "bhoopali", "bhupali"],
["Bhairav", "SrGmPdN^S", "^SNdPmGrS", "GmP PGm mGr Gmd", "rdS", "bhairav", "bhairav"],
["Malkauns", ".nSgmdn^S", "^SndmgS", "dnS ngS gmgS mdm gmd mdn dmg", "Sgmdn", "malkauns", "malkauns"],
["Bageshri", "SgmDn^S", "^SnDmPDmgRS", "DnS Sgm gmD DnD Dmg mgR PDm", "mS", "bageshree", "bageshri"],
["Durga", "SRmPD^S", "^SDPmRS", "RmP DPm mRS", "S", null, "durga"],
["Kafi", "SRgmPDn^S", "^SnDPmgRS", "Rgm mgR gRS nDnP PDm", "PS", "kafi", "kafi"],
["Bilawal", "SRGmPDN^S", "^SNDPmGRS", "GRG mGP DNP", "GD", "bilawal", "bilawal"],
["Khamaj", "SGmPDN^S", "^SnDPmGRS", "GmP DnD PDm DmG", "G", "khamaj", "khamaj"],
["Asavari", "SRmPd^S", "^SndPmgRS", "RmP dPm mgR", "S", null, "asavari"],
["Bhimpalasi", ".nSgmPn^S", "^SnDPmgRS", "nSg nSm gmn gmP Pmg mgR", "mS", "bhimpalasi", "bhimpalasi"],
["Marwa", ".NrGMDN^S", "^SNDMGrS", "DNr NrG GrN DMG MGr", "rD", "marwa", "marwa"],
["Todi", "SrgMdN^S", "^SNdPMgrS", "rgr gMd Mgr grS", "gd", "todi", "todi"],
["Bhairavi", "SrgmPdn^S", "^SndPmgrS", "Srg gmd dPm PmP mgr grS", "mS", "bhairavi", "bhairavi"],
["Hansadhwani", "SRGPN^S", "^SNPGRS", "RGP PNP GRS", "S", null, "hansadhwani"],
["Ahir Bhairav", "SrGmPDn^S", "^SnDPmGrS", "nrS GrS DnD", "S", null, "ahir-bhairav"]
]
const library=profiles.map(([name,u,d,...rest])=>[name,u.replace(/[.^]/g,''),d.replace(/[.^]/g,''),...rest])

// George Howlett's Raga Junglism. Each profile slug links to the source.
// Compact, in-scale pakad and chalan fragments in pitch-class notation.
const movements={
 "Jaunpuri": [
  "dmPmgRS mPdmPgRS",
  "nSRndS mRmP ndP dmPmgRS mRmPndS nSRndP mPSndP mPmdP dmPmg SRS"
 ],
 "Rageshri": [
  "DnSGm mGmRS",
  "DnSGm SGmD nDm GmDn DSnS DnSG mGRnS SnDm GmD GmGR SnDnS"
 ],
 "Ramkali": [
  "",
  "SGmPMP MPd ndP dMPGm dNS rNSNd rGmP GmGrS"
 ],
 "Gunkali": [
  "PdP dPmrS",
  "ddS rrS mmPm PPdm Pmr rSddS mPdS SrSdP rSdP dmPd mrS"
 ],
 "Dhani": [
  "nSg SgmPg nPgS",
  "SnSgS nSmgmP gmPnPg mPnP PnS nSgS"
 ],
 "Patdeep": [
  "NSgmP gmPNSDP",
  "NSgSRS NSgmP NSgmPg gmPN mPgmPN NDNS NSgRS NSDP"
 ],
 "Bhinnashadja": [
  "",
  "SDNSGm mGS NDNSGm GmDGm mGGmND GmGSG mDNS DNSG NDm GmGS"
 ],
 "Shuddha Kalyan": [
  "SDS RGPMG PMGRS",
  "SNDS SNR NDG RGRGRS GRPMG GRG PMDPGR GRGPNDS SNRSNDP RGPGRS"
 ],
 "Jait Kalyan": [
  "",
  "SSG PDPG GRS PPSS SRSP"
 ],
 "Alhaiya Bilawal": [
  "",
  "SGRGP GPDNDPmG GPNDNS RSNDnDP GmnDP DGPmG RGPmG mRS"
 ],
 "Charukeshi": [
  "GmRS ndnS",
  "dnSRGmGR RGmdP RGmRS"
 ],
 "Jaijaivanti": [
  "SDnR GmGR RgRS",
  "NSNDnR RGRGmPmGR RgRSRNS DnGRGmP DmPNS NRSnDP PDmGR gRNS RnDPR"
 ],
 "Jog": [
  "GmgS GmSgS nSgSgS",
  "SngS nPngS nSG SGGm GmgS SGmP mnP GmPn PnS nPmG SGmgS"
 ],
 "Jogkauns": [
  "GmdPm PdNdPm GmgS",
  "SGmPm mSgS GGm GmNd SNS PdNd mPmGm"
 ],
 "Pilu": [
  "PNS gRS",
  "SgmPNS SNS PmG mPdP mgRSnS"
 ],
 "Shyam Kalyan": [
  "",
  "SRNSmR PGMR mRN"
 ],
 "Kamod": [
  "SmRP PPS GmPGmRS",
  "SmRmRP GmPGmSRS SmRRP MPDP GmDDP PPS SRS SRSDD"
 ],
 "Darbari Kanada": [
  "SRmg SdnP mgmR",
  "SnSRS ndnP PdPd dnRS nPmg mgm SRS mmP PnP nnPmPnmg mgmRS"
 ],
 "Adana": [
  "RmP nmP mPSdnP",
  "PnmP PSdnP nmPgmRS nSRmPnP mPnSRS RnSdnP mPS"
 ],
 "Jhinjhoti": [
  "DSRmG SRnD PDS",
  "DSRmG DmPG GmGRS nDP RnDP"
 ],
 "Tilang": [
  "GmPnP GmPNS",
  "SGmPnP mGPmG GmPNS PnP GmPNSGS mPnP mGPmGS"
 ],
 "Lalit": [
  "MmG NrGm MdNS",
  "NrGm MmG MdNS NrNdMd MGrS"
 ],
 "Miyan Malhar": [
  "nDNS mmR mRP mgmRS",
  "nDN mmR mRP mgmRS mPnDnDN SDnmP mPDNS SRS DnmP nnPmPmg Pmg mgmR"
 ],
 "Gaud Malhar": [
  "",
  "SRS RGm GmRP mPDnP mPDNS RmnRS SDnDP GPmG mGmR NRS"
 ],
 "Chandrakauns": [
  "mdNd mgmgS",
  "dNS mgmgS Smgmg Smgmd mNdN dSNS SNdm gmgS"
 ],
 "Puriya": [
  "NrGM NMG MMG",
  "NDNrG NrGM GMDN NMG GMD GMG MMG MGrS"
 ],
 "Sohani": [
  "GMDNSrS GMDGMG",
  "GMDGMG NSG MDNSrS SrNSDN NDG MGrS"
 ],
 "Multani": [
  "NSgMPg MgMPN",
  "NSgSrS SgM MgMg MgMPN PNS NSdP MPgMg SgMPg MgSrN NSMg SrS"
 ],
 "Madhuvanti": [
  "gMPNS DMPg PgRSR",
  "SNS MgRSRS MgPM gMgP PMDDP gMPN PNSgRS RNSDP DMPg MPgRSR"
 ],
 "Gorakh Kalyan": [
  "SRmnD RmRSn",
  "SRm nDS mRm DnDm mRnDS mDnDm"
 ],
 "Chhayanat": [
  "",
  "SRGmP SDnP NSGR RGmD PRGmRS RGmnDP PDPPS SNRS DPm GmnDPR GmRS SSmGP DNS SDPR GmP"
 ],
 "Poorvi": [
  "dPMP GMGrS",
  "SNSrG MGrG rGmG rGMP dMPM GmrG MdNS NrNd dMGmrG rSNSrG"
 ],
 "Puriya Dhanashri": [
  "NrGMP PMGMrGP",
  "NrGMP PMGMrG MdP MdNS NdP PdPMGMrG"
 ],
 "Basant": [
  "MdS NdP PMGM MGrS",
  "MdNS NdPMGMG MGMdMNdSNrS rNdP dPMGMG GMNdPMG MGrS SmG"
 ],
 "Madhmad Sarang": [
  "nSR RmR nPmR",
  "nSR RmR PmR nPmRnS nPmR RnS"
 ],
 "Shuddha Sarang": [
  "RMPmR NDSNRS",
  "SNSR RmR PNDS NRS PRmR NSR NSRmRMP RMPN PNSRS RSNDP mRSN"
 ],
 "Brindavani Sarang": [
  "RmPmR mPnPmR RmPNS",
  "NSR RmPmR RmPnP RmPNS RNSnP nPmR"
 ],
 "Bhupal Todi": [
  "grSdS PdSrg",
  "dSgrgrS SgrgP gPdP gPdS SdSgrgP grS SdP gPdPgrS"
 ],
 "Bilaskhani Todi": [
  "SrgP Pdndm rgrS",
  "SrgP PdP Pdndmgr rgrS Srnd dSrgrnd gPdmgr grn"
 ],
 "Hameer": [
  "GmND DDP",
  "GmND GmDNS SND PMPGmR PGmRS"
 ],
 "Shree": [
  "SNr rrP",
  "SNr NGr MGr rMP PMGr rMPd rMPNS PNSNr rNdMd MPdMGr rdMGr GrSNr GrS"
 ],
 "Shankara": [
  "GPNPG GPNDNS",
  "PNSG GPRGRS GPNDSNPG GPNDNS RNSNDSN DPG GPNPG"
 ],
 "Marubihag": [
  "NSGMPMG SmGP MGSRS",
  "PNSG RSRS NSGMPMG SmGMDP DMPMG GMPNDP PMGMGNS RNSNDP DPMG GMDPMG GMGRS"
 ],
 "Gaud Sarang": [
  "GRmGPRS",
  "SRNSGRmG GmRmG SGRmGP PMPMPMG PMDPS NRSNDP PMDPMG RGRm GPRS"
 ],
 "Deshkar": [
  "PGPD PDGP",
  "SRGPD DGP PDGP DSRDRS SDDP GRS SDS SGPDP"
 ],
 "Tilak Kamod": [
  "PNSRGS SPDmG SRGSN",
  "SNS RmPNS RSNS PDPmG GRGRS"
 ],
 "Des": [
  "RRmP nDP RmGR",
  "NSRmGR RRmmP RmPnDP mPNNS NSR RGNS RnDP PDmGR mGR"
 ],
 "Bihag": [
  "NSGm PMGmG PmGRS",
  "NSGm GRS NSGmGP PMGmG PmG PGmG GmPDGmG PmGRS"
 ],
 "Kedar": [
  "MPDPm",
  "SRS MPDPm MPDNS NSDNDP DMPm mRRS"
 ],
 "Yaman": [
  "DNR GMD PMGRS",
  "NDNRG GMDN SNDNDP MGRG GMPMGR GRS"
 ],
 "Bhupali": [
  "SRS SDS SGRG GRS",
  "SSD SRG GRS SDS SGRG GRPG PRG RGR SRS GRGP PGDPPG GPRG"
 ],
 "Bhairav": [
  "GmP GmGrS NdNS NSNdP",
  "SGr GrS NdNS NSGm GmGrS SrGmP PGmNd PGmPGmGr GmNd GmPdNS rSNSNd"
 ],
 "Malkauns": [
  "ndnS mgmgS",
  "SdnS dnSmgm mgS Sgmdm gmdn mdndnS nSgnSnd gmdm SgmgnS"
 ],
 "Bageshri": [
  "SgmD gmnD mPDmg",
  "SnD DnS Sgm gmD gmnD gmDnS mgRS SnDm mPDmg"
 ],
 "Durga": [
  "RRmR DDS DmPDS",
  "RmPD PDm mPDDm DmPDS DDS SDDm mPD mRDS"
 ],
 "Kafi": [
  "mPD mPmgR",
  "SRgmP mPDmgR gRSRmP PnPmPgRS mPmgRg mPDmPgR gRgS SgRS mPDnS DnDPDnS RnSnDP"
 ],
 "Bilawal": [
  "SGRGP PNDNS PDmGmRS",
  "SGRGP GPDNDPmG GPNDNS DGPmG RGPmG mRS"
 ],
 "Khamaj": [
  "SGmP nDP DmG",
  "SGmPDnD SnD mDmG mPDmG SnDPDmG"
 ],
 "Asavari": [
  "nSR ndP mPd mgR",
  "PmPSnd PdnS dgRgRSRnd dmPmg SRS mRmPnd"
 ],
 "Bhimpalasi": [
  "nSm gmPnDP nSmgRS",
  "nSgR SnSm gmPnDP mPgmPSn PnSgRS SnDP DPmPmg mPmg mgRS"
 ],
 "Marwa": [
  "DNrG MGrN DNrS",
  "DNrGMD MGrND NGr DNrS"
 ],
 "Todi": [
  "rgrS gMd",
  "NSrg rgr rgMP gMdP MgMd NdP MdNS NSrgr dNSrg rgrS NrNdP NdMg"
 ],
 "Bhairavi": [
  "SgmPdP",
  "SnSgmdP mgmP dmPmg dnSrgrS gmdnS SrnSndP dPmPmg Srgm grS"
 ],
 "Hansadhwani": [
  "PNS SGR",
  "PNSGR RGPGR SRG RSR GPN PNS RGRS NPGPGR"
 ],
 "Ahir Bhairav": [
  "DnrS GmGrS",
  "DnrS SrGm GmGr GmPDnDP DnS SnDP"
 ]
}
// Reviewed pakad fragments from the Rag table on Scribd.
const tableCues={
 "Bhairav": "GmP",
 "Bhairavi": "SgmP",
 "Bhimpalasi": "nSm mPg mgRS",
 "Bhupali": "GRSD SRG DPG",
 "Bihag": "GmP GmG",
 "Bilaskhani Todi": "dSrg",
 "Darbari Kanada": "gmRS dnSRS",
 "Des": "RmP nDP DmGR",
 "Deshkar": "DDP GPDP GRS",
 "Durga": "DmR mPDmR",
 "Kamod": "MPDP GmP GmRS",
 "Kedar": "DPm PmRS",
 "Malkauns": "mdnd",
 "Miyan Malhar": "RmRS PgmRS",
 "Patdeep": "mPNS",
 "Shuddha Kalyan": "GRS NDNDP",
 "Tilak Kamod": "RPmG",
 "Tilang": "NSGmP SnP"
}
function pitch(x,start,rate){
 // YIN cumulative mean normalized difference over a fixed comparison window
 const max=Math.ceil(rate/65), n=3*max, d=new Float64Array(max+2)
 let power=0,total=0
 for(let i=0;i<n;i++)power+=x[start+i]**2
 if(power/n<1e-7)return
 for(let lag=1;lag<=max+1;lag++){
 let sum=0
 for(let j=start;j<start+n;j++)sum+=(x[j]-x[j+lag])**2
 total+=sum;d[lag]=sum*lag/(total||1)
 const k=lag-1
 if(k>=rate/1150&&d[k]<.22&&d[k]<d[lag]&&d[k]<=d[k-1]){
 const f=rate/(k+.5*(d[k-1]-d[lag])/(d[k-1]+d[lag]-2*d[k]))
 return 69+12*Math.log2(f/440)
 }
 }
}
async function extract(x,rate,progress){
 const frames=[],hop=Math.round(rate*.03)
 let a=0,b=0
 for(let i=0;i+4*Math.ceil(rate/65)+2<x.length;i+=hop){
 let p=pitch(x,i,rate); frames.push(p)
 if(p!=null){a+=Math.cos(2*Math.PI*p);b+=Math.sin(2*Math.PI*p)}
 if(frames.length%200===0){progress(Math.round(100*i/x.length));await new Promise(r=>setTimeout(r,0))}
 }
 const offset=Math.atan2(b,a)/(2*Math.PI),notes=[]
 for(let i=0,j;i<frames.length;i=j){
 let p=Math.round(frames[i]-offset)
 for(j=i+1;j<frames.length&&Math.round(frames[j]-offset)===p;j++);
 const prev=notes.at(-1),gap=prev?i*hop/rate-prev.t-prev.len*hop/rate:1
 const slide=prev&&Math.abs(prev.p-p)>=2&&gap<.24&&frames.slice(Math.max(0,i-Math.round(gap*rate/hop)),i).some(v=>v>Math.min(prev.p,p)+offset+.45&&v<Math.max(prev.p,p)+offset-.45)
 if(j-i>=3)notes.push({gap,slide,p,t:i*hop/rate,hz:440*2**((p+offset-69)/12),len:j-i})
 }
 notes.seconds=x.length/rate
 if(typeof spectrum==="function")notes.spectrum=spectrum(x,rate,offset)
 return notes
}
function rank(notes,tonic=-1){
 const all=[]
 for(let sa=0;sa<12;sa++){
 if(tonic>=0&&sa!=tonic)continue
 const seq=notes.map(n=>keys[(n.p-sa+120)%12]).join(''), distinct=new Set(seq)
 const connected=notes.map((n,i)=>i&&!(n.gap>.24)&&Math.abs(n.p-notes[i-1].p)<=9)
 const segments=Array.from(seq,(k,i)=>(connected[i]?'':' ')+k).join('')
 let weight=0,root=0
 notes.forEach((n,i)=>{let w=Math.sqrt(n.len);weight+=w;if(seq[i]=='S')root+=w})
 for(const [name,up,down,phrases,rests="S"] of library){
 const scale=new Set(up+down)
 let fit=0,steps=0,count=0
 notes.forEach((n,i)=>{
 if(scale.has(seq[i]))fit+=Math.sqrt(n.len)
 if(connected[i]&&n.p!==notes[i-1].p){
 count++
 const pair=seq.slice(i-1,i+1)
 // A vakra ascent may contain falling intervals and vice versa.
 if(Math.abs(n.p-notes[i-1].p)<=6&&(up.includes(pair)||down.includes(pair)))steps++
 }
 })
 const hits=phrases.split(' ').filter(s=>segments.includes(s))
 const coverage=[...scale].filter(s=>distinct.has(s)).length/scale.size
 const score=.4*fit/weight+.19*coverage+.16*steps/(count||1)+.13*Math.min(1,hits.length/2)+.08*Math.min(1,root/weight*4)+.04*(seq.endsWith('S')?1:0)
 all.push({coverage,steps:steps/(count||1),phrases,rests,name,sa,score,seq,hits,up,down,fit:fit/weight})
 }
 }
 return all.sort((a,b)=>b.score-a.score)
}
function sample(seq,base){
 const rate=16000,size=7200,x=new Float32Array(size*seq.length)
 for(let i=0;i<x.length;i++){
 const t=i%size/rate,p=2*Math.PI*base*2**(seq[Math.floor(i/size)]/12)*t
 x[i]=Math.min(1,t*60,(.45-t)*40)*Math.exp(-2*t)*(.5*Math.sin(p)+.2*Math.sin(2*p)+.1*Math.sin(3*p))
 }
 return x
}
