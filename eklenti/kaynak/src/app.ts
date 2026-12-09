import './styles.css'
import { ELEMENTS, CONFIG, STATUS, calismaSaati } from './constants'
import { Durum, rol } from './paylasim'
import { updateConnectionStatus, isLastestVersion } from './utils'
import { sendHeartbeat } from './gonder'
import Storage from './storage'

export class HisarDosyaBilgi {
	private static intervalRef: any = null

	public static async getActiveFile(): Promise<any> {}

	public static initialize(): void {
		console.log('[Hisar] Eklenti basliyor')
		console.log(`[Hisar] Heartbeat interval: ${CONFIG.HEARTBEAT_INTERVAL}ms`)

		Storage.restoreConfigs()
		this.init()
	}

	public static stop(): void {
		console.log('[Hisar] Gonderim durdu')
		clearInterval(this.intervalRef)
	}

	public static init(): void {
		// v2: ayar her turda dosyadan okunur (panelden kapatilinca arka plan da durur)
		clearInterval(this.intervalRef)
		this.intervalRef = setInterval(() => this.tur(), CONFIG.HEARTBEAT_INTERVAL)
		if (rol() === 'panel') {
			// Panel yalniz durumu gosterir; arka plan calismiyorsa (son 7 dk'da gonderim yoksa) gonderimi kendisi yapar
			setInterval(() => this.durumGoster(), 10000)
			this.durumGoster()
		}
	}

	private static durumGoster(): void {
		if (!Storage.isExtensionEnabled()) return updateConnectionStatus(STATUS.DISCONNECTED)
		const d = Durum.oku()
		if (d && Date.now() - d.zaman < 7 * 60 * 1000) updateConnectionStatus(d.sonuc)
		else if (!calismaSaati()) updateConnectionStatus(STATUS.CONNECTED)
	}

	private static async tur(): Promise<void> {
		if (!Storage.isExtensionEnabled()) return
		if (!calismaSaati()) return // gece ve pazar gonderilmez
		if (rol() === 'panel') {
			const d = Durum.oku()
			if (d && d.kaynak === 'arka' && Date.now() - d.zaman < 7 * 60 * 1000) return
		}

		const activeFile = await this.getActiveFile()
		if (!activeFile) return

		const sonuc = await sendHeartbeat({ file: activeFile, time: Date.now() })
		console.log('[Hisar] Heartbeat response:', sonuc)
		Durum.yaz({ zaman: Date.now(), sonuc, kaynak: rol() })
		if (rol() === 'panel') updateConnectionStatus(sonuc)
	}

	public static initListeners(): void {
		document
			.getElementById(ELEMENTS.API_KEY_SAVE_BTN)
			?.addEventListener('click', this.handleApiKeySaveClick)

		document
			.getElementById(ELEMENTS.EXTENSION_ENABLED_CHECKBOX)
			?.addEventListener('change', this.handleExtensionEnabledClick)

		document
			.getElementById(ELEMENTS.CONFIG_SAVE_BTN)
			?.addEventListener('click', this.handleConfigSaveClick)

		document
			.getElementById(ELEMENTS.CONFIG_RESET_BTN)
			?.addEventListener('click', this.handleConfigResetClick)

		isLastestVersion().then((isLatest) => {
			if (!isLatest)
				document.getElementById(ELEMENTS.EXTENSION_UPDATE_AVAILABLE).style.display = 'block'
		})
	}

	private static handleApiKeySaveClick = async (): Promise<void> => {
		console.log('[Hisar] Updating API key')
		await Storage.saveSecureKey()
		this.init()
	}

	private static handleExtensionEnabledClick = (): void => {
		Storage.saveIsEnabled()
		this.init()
	}

	private static handleConfigSaveClick = (): void => {
		Storage.manageStorage()
		this.init()
	}

	private static handleConfigResetClick = (): void => {
		Storage.manageStorage(true)
		this.init()
	}
}
