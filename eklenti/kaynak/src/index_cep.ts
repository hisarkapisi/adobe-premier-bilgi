// SWC innit
import '@spectrum-web-components/theme/sp-theme.js'
import '@spectrum-web-components/theme/src/themes.js'
// SWC Components
import '@spectrum-web-components/status-light/sp-status-light.js'
import '@spectrum-web-components/action-button/sp-action-button.js'
import '@spectrum-web-components/field-label/sp-field-label.js'
import '@spectrum-web-components/textfield/sp-textfield.js'
import '@spectrum-web-components/checkbox/sp-checkbox.js'
import '@spectrum-web-components/divider/sp-divider.js'
import '@spectrum-web-components/button/sp-button.js'
import '@spectrum-web-components/link/sp-link.js'
// Local
import { HisarDosyaBilgi } from './app'
import { HostInformation } from './utils'
import { yokla, rapor } from './izle'

const csInterface = new CSInterface()
// v2: ayni paket iki uzanti olarak calisir: gorunmez arka plan (gonderir) ve panel (ayar + durum)
;(globalThis as any).__hisarRol = /\.arka$/.test(csInterface.getExtensionID() || '') ? 'arka' : 'panel'

// * UTIL
const asyncEvalScript = (script: string): Promise<string> => {
	return new Promise((resolve, _) => {
		csInterface.evalScript(script, resolve)
	})
}

// * Hisar Kapisi: Premiere projesindeki medya dosyalari (ad + bayt), en buyuk 50 tanesi
const HisarMedya: { yol: string | null; zaman: number; liste: { ad: string; boyut: number }[] } = {
	yol: null,
	zaman: 0,
	liste: [],
}
const MEDYA_BETIGI = String.raw`(function(){var s=[],n=0,r=/\.(mp4|mov|mxf|mts|m2ts|avi|mkv|braw|r3d|crm|wav|mp3|m4a|aif|aiff)$/i;function w(it,d){if(d>12)return;for(var i=0;i<it.children.numItems;i++){if(n++>3000)return;var c=it.children[i];if(c.type==2){w(c,d+1);}else{try{var p=c.getMediaPath();if(p&&r.test(p)){var f=new File(p);if(f.exists&&f.length>0){s.push(f.length+'\t'+p.replace(/^.*[\\\/]/,''));}}}catch(e){}}}}if(!app.project||!app.project.rootItem)return '';w(app.project.rootItem,0);return s.join('\n');})()`
const medyaListesi = async (): Promise<{ ad: string; boyut: number }[]> => {
	const ham = await asyncEvalScript(MEDYA_BETIGI)
	if (!ham || ham === 'EvalScript error.') return []
	const gorulen: { [k: string]: boolean } = {}
	const liste: { ad: string; boyut: number }[] = []
	for (const satir of ham.split('\n')) {
		const t = satir.indexOf('\t')
		if (t < 1) continue
		const boyut = parseInt(satir.slice(0, t), 10)
		const ad = satir.slice(t + 1).normalize('NFC')
		const anahtar = ad + '|' + boyut
		if (!ad || !(boyut > 0) || gorulen[anahtar]) continue
		gorulen[anahtar] = true
		liste.push({ ad, boyut })
	}
	liste.sort((a, b) => b.boyut - a.boyut)
	return liste.slice(0, 50)
}

const updateTheme = () => {
	const themeInfo = csInterface.getHostEnvironment().appSkinInfo
	const element = document.querySelector('sp-theme')

	if (!element || !themeInfo) return
	console.log('[Hisar] Updating theme', themeInfo)

	const getRgbLightness = ({ red, green, blue }: { [key: string]: number }) => {
		if (!green || !red || !blue) return

		const max = Math.max(red, green, blue)
		const min = Math.min(red, green, blue)
		const lightness = Math.round((max + min) / 2)
		return lightness // should be a percentage, but is easier this way
	}

	// The lightness goes from 0 to 255, we just divide it into four (255/4 = 63.75)
	const LIGHT = 255 / 4
	const value = getRgbLightness(themeInfo.panelBackgroundColor.color)
	if (value === null) return

	let theme = null
	if (value <= LIGHT) theme = 'darkest'
	else if (value <= LIGHT * 2) theme = 'dark'
	else if (value <= LIGHT * 3) theme = 'lightest'
	else if (value <= LIGHT * 4) theme = 'light'

	console.log('[Hisar] Updating "sp-theme" to', theme)
	const { red, green, blue } = themeInfo.panelBackgroundColor.color
	element.style.background = `rgb(${red},${green},${blue})`
	element.setAttribute('color', theme)
}

HisarDosyaBilgi.getActiveFile = async () => {
	// Hisar Kapisi: Premiere'de app.activeDocument yoktur; acik projenin (.prproj) yolu ve
	// projede kullanilan medya dosyalarinin ad + boyutu gonderilir (video klasoru QNAP dizininden bulunur)
	if (csInterface.getHostEnvironment().appName === 'PPRO') {
		const projePath = await asyncEvalScript('app.project ? app.project.path : ""')
		if (!projePath || projePath.indexOf('Error') === 0 || projePath === 'EvalScript error.') return null
		const yol = projePath.replace(/^\\\\\?\\/, '').replace(/\\/g, '/')
		const simdi = Date.now()
		if (HisarMedya.yol !== yol || simdi - HisarMedya.zaman > 10 * 60 * 1000) {
			HisarMedya.liste = await medyaListesi()
			HisarMedya.yol = yol
			HisarMedya.zaman = simdi
		}
		;(globalThis as any).__hisarMedya = HisarMedya.liste
		;(globalThis as any).__hisarDurum = await rapor(asyncEvalScript)
		return yol
	}
	const currentDocument = await asyncEvalScript('app.activeDocument.fullName')
	// ERROR 1302 === no active document
	if (currentDocument.startsWith('Error 1302:')) return null

	const realPath = await asyncEvalScript(`File('${currentDocument}').fsName`)
	const normalizedPath = realPath.replace(/\\/g, '/')

	console.log('Documents:', currentDocument, normalizedPath)
	return normalizedPath
}

HostInformation.init_CEP()
// v2: 15 sn'de bir Premiere'de hareket var mi diye bakilir (yalniz Premiere'in kendi proje bilgisi)
if (csInterface.getHostEnvironment().appName === 'PPRO') setInterval(() => yokla(asyncEvalScript), 15000)
console.log('[Hisar] Host name:', HostInformation.HOST_NAME)
HisarDosyaBilgi.initialize()
if ((globalThis as any).__hisarRol === 'panel') HisarDosyaBilgi.initListeners()

//* All links must be handled or else the extension will be used like a browser
document.querySelectorAll('sp-link')?.forEach((el) => {
	el.addEventListener('click', (event) => {
		event.preventDefault()
		const target = event.target as HTMLAnchorElement
		target?.href && csInterface.openURLInDefaultBrowser(target.href)
	})
})

//* Fix shadowRoot not working properly with text inputs
// Generates an array of keyboard events ranging from 65(a) to 109(-)
// This doesn't not include their shift pressing version
const keyCodes: Partial<KeyboardEvent>[] = [...Array(110 - 65)].map((_, accumulator) => {
	return { keyCode: 65 + accumulator }
})
csInterface.registerKeyEventsInterest(JSON.stringify(keyCodes))

// Init theme events
updateTheme()
csInterface.addEventListener(CSInterface.THEME_COLOR_CHANGED_EVENT, updateTheme, null)
