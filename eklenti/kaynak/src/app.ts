import './styles.css'
import { ELEMENTS, CONFIG, STATUS } from './constants'
import { updateConnectionStatus, isLastestVersion } from './utils'
import { sendHeartbeat } from './gonder'
import Storage from './storage'

export class HisarDosyaBilgi {
	private static intervalRef: NodeJS.Timer | null = null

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
		const isDisabled = !Storage.isExtensionEnabled()
		if (isDisabled) {
			this.stop()
			updateConnectionStatus(STATUS.DISCONNECTED)
			return
		}

		this.intervalRef = setInterval(async () => {
			console.log('[Hisar] Created heartbeat interval')
			if (isDisabled) return

			const activeFile = await this.getActiveFile()
			console.log('[Hisar] Active file:', activeFile)
			if (!activeFile) return

			const heartbeatResponse = await sendHeartbeat({
				file: activeFile,
				time: Date.now(),
			})

			console.log('[Hisar] Heartbeat response:', heartbeatResponse)

			if (isDisabled) {
				updateConnectionStatus(STATUS.DISCONNECTED)
				return
			}
			updateConnectionStatus(heartbeatResponse)
		}, CONFIG.HEARTBEAT_INTERVAL)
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
