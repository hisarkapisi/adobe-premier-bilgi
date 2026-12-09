// Hisar Kapisi v2: Premiere icindeki calisma hareketi ve timeline ozeti.
// Yalniz Premiere'in kendi proje/sequence bilgisi okunur; ekran, klavye, fare ya da baska program okunmaz.
import { PLUGIN } from './constants'

type Calistir = (betik: string) => Promise<string>

// Ucuz parmak izi (15 sn'de bir): aktif sequence, oynatma konumu, sure, klip sayisi, secim, isaret.
// Iki okuma arasinda degisirse editor Premiere'de bir sey yapmis demektir (duzenleme ya da oynatma).
const PARMAK = String.raw`(function(){try{var p=app.project;if(!p)return '';var s=p.activeSequence;if(!s)return 'yok';var n=0,i;for(i=0;i<s.videoTracks.numTracks;i++)n+=s.videoTracks[i].clips.numItems;for(i=0;i<s.audioTracks.numTracks;i++)n+=s.audioTracks[i].clips.numItems;var sec=0;try{sec=s.getSelection().length}catch(e){}var oy='';try{oy=s.getPlayerPosition().ticks}catch(e){}return s.sequenceID+'|'+oy+'|'+s.end+'|'+n+'|'+sec+'|'+s.markers.numMarkers}catch(e){return 'hata'}})()`

// Ayrintili ozet (sequence degisince ya da hareket varken en fazla 5 dk'da bir): ad, sure, iz ve klip sayilari,
// grafik (MOGRT), ic ice sequence (multicam/nest), isaret. Cok buyuk timeline'da klip klip gezinti atlanir.
const DETAY = String.raw`(function(){try{var p=app.project;if(!p||!p.activeSequence)return '';var s=p.activeSequence,T=254016000000,o=[],i,j,t,c,vk=0,ak=0,v1=0,mg=0,ic=0,dv=0,da=0,top=0;function a(k,v){o.push(k+'\t'+String(v).replace(/[\t\n\r]/g,' '))}for(i=0;i<s.videoTracks.numTracks;i++)top+=s.videoTracks[i].clips.numItems;var ayrinti=top<=1500;for(i=0;i<s.videoTracks.numTracks;i++){t=s.videoTracks[i];if(t.clips.numItems>0)dv++;vk+=t.clips.numItems;if(i==0)v1=t.clips.numItems;if(ayrinti){for(j=0;j<t.clips.numItems;j++){c=t.clips[j];try{if(c.isMGT&&c.isMGT())mg++}catch(e){}try{if(c.projectItem&&c.projectItem.isSequence())ic++}catch(e){}}}}for(i=0;i<s.audioTracks.numTracks;i++){t=s.audioTracks[i];if(t.clips.numItems>0)da++;ak+=t.clips.numItems}a('ad',s.name);a('sure_sn',(parseFloat(s.end)/T).toFixed(1));try{a('oynatma_sn',s.getPlayerPosition().seconds.toFixed(1))}catch(e){}a('video_iz',s.videoTracks.numTracks);a('ses_iz',s.audioTracks.numTracks);a('dolu_video_iz',dv);a('dolu_ses_iz',da);a('video_klip',vk);a('ses_klip',ak);a('v1_klip',v1);if(ayrinti){a('grafik',mg);a('ic_sequence',ic)}a('isaret',s.markers.numMarkers);try{a('sequence_sayisi',p.sequences.numSequences)}catch(e){}return o.join('\n')}catch(e){return ''}})()`

const durum = {
	parmak: '',
	sonHareket: 0, // ms
	hareket: 0, // son rapordan beri degisim sayisi
	dakikalar: new Set<number>(), // son rapordan beri hareket olan dakikalar
	detay: null as any,
	detayZaman: 0,
	detaySeq: '',
}

const ayristir = (ham: string): any => {
	if (!ham || ham === 'EvalScript error.') return null
	const o: any = {}
	for (const satir of ham.split('\n')) {
		const t = satir.indexOf('\t')
		if (t < 1) continue
		const k = satir.slice(0, t)
		const v = satir.slice(t + 1)
		o[k] = k === 'ad' ? v.normalize('NFC').slice(0, 200) : Number(v)
	}
	return o
}

export const yokla = async (calistir: Calistir): Promise<void> => {
	const p = await calistir(PARMAK)
	if (!p || p === 'hata' || p === 'EvalScript error.') return
	if (durum.parmak && p !== durum.parmak) {
		durum.sonHareket = Date.now()
		durum.hareket++
		durum.dakikalar.add(Math.floor(durum.sonHareket / 60000))
	}
	durum.parmak = p
}

export const rapor = async (calistir: Calistir): Promise<any> => {
	const simdi = Date.now()
	const seq = durum.parmak.split('|')[0]
	const seqVar = !!seq && seq !== 'yok'
	if (
		seqVar &&
		(seq !== durum.detaySeq ||
			(simdi - durum.detayZaman > 5 * 60 * 1000 && durum.sonHareket > durum.detayZaman))
	) {
		durum.detay = ayristir(await calistir(DETAY))
		durum.detaySeq = seq
		durum.detayZaman = simdi
	}
	const r = {
		surum: PLUGIN.VERSION,
		hareket: durum.hareket,
		aktif_dakika: Math.min(5, durum.dakikalar.size),
		son_hareket_sn: durum.sonHareket ? Math.round((simdi - durum.sonHareket) / 1000) : null,
		sequence: seqVar ? durum.detay : null,
	}
	durum.hareket = 0
	durum.dakikalar.clear()
	return r
}
