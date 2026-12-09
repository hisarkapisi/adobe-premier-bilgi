// Hisar Kapisi v2: panel ile arka plan surecinin ortak ayar/durum dosyalari.
// Iki CEP uzantisi (panel + gorunmez arka plan) ayni localStorage'i paylasmayabilir; bu yuzden
// ayar ve son gonderim durumu kullanicinin uygulama klasorunde kucuk JSON dosyalarinda tutulur.
const fs = require('fs')
const path = require('path')
const os = require('os')

const DIZIN = path.join(
	process.env.APPDATA || path.join(os.homedir(), 'Library', 'Application Support'),
	'HisarDosyaBilgi'
)

const oku = (ad: string): any => {
	try {
		return JSON.parse(fs.readFileSync(path.join(DIZIN, ad), 'utf8'))
	} catch (e) {
		return null
	}
}

const yaz = (ad: string, deger: any): void => {
	try {
		fs.mkdirSync(DIZIN, { recursive: true })
		const hedef = path.join(DIZIN, ad)
		fs.writeFileSync(hedef + '.tmp', JSON.stringify(deger))
		fs.renameSync(hedef + '.tmp', hedef)
	} catch (e) {
		console.error('[Hisar] Dosya yazilamadi', ad, e)
	}
}

export interface AyarVeri {
	anahtar?: string
	acik?: boolean
}

export interface DurumVeri {
	zaman: number // son gonderim (ms)
	sonuc: number // STATUS degeri
	kaynak: 'arka' | 'panel'
}

export const Ayar = {
	oku: (): AyarVeri => oku('ayar.json') || {},
	yaz: (a: AyarVeri): void => yaz('ayar.json', { ...Ayar.oku(), ...a }),
}

export const Durum = {
	oku: (): DurumVeri | null => oku('durum.json'),
	yaz: (d: DurumVeri): void => yaz('durum.json', d),
}

export const rol = (): 'arka' | 'panel' => ((globalThis as any).__hisarRol === 'arka' ? 'arka' : 'panel')
