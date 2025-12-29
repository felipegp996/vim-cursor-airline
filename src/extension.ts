import * as vscode from 'vscode';
import { PollingModeTracker } from './services/pollingModeTracker';
import { DecorationService, DecorationConfig, IndicatorStyle, ModeDisplayMode } from './services/decorationService';
import { Mode } from './config/modeEnum';

let modeTracker: PollingModeTracker | undefined;
let decorationService: DecorationService | undefined;
let outputChannel: vscode.OutputChannel | undefined;

/**
 * Log messages to the Vim Airline output channel
 */
function log(message: string): void {
	if (!outputChannel) {
		outputChannel = vscode.window.createOutputChannel('Vim Airline');
	}
	outputChannel.appendLine(message);
	console.log(message);
}

/**
 * Load extension configuration
 */
function getConfig(): DecorationConfig {
	const config = vscode.workspace.getConfiguration('vim-airline');
	return {
		style: (config.get('style', 'background') as IndicatorStyle),
		useSystemTheme: config.get('useSystemTheme', true),
		customColors: config.get('customColors', {}),
		showModeText: (config.get('showModeText', 'abbreviation') as ModeDisplayMode),
	};
}

/**
 * Check if VSCodeVim extension is available
 */
async function initializeVimExtension(): Promise<boolean> {
	try {
		const vimExtension = vscode.extensions.getExtension('vscodevim.vim');
		
		if (!vimExtension) {
			log('VSCodeVim extension not found');
			vscode.window.showWarningMessage(
				'Vim Airline: VSCodeVim extension not found. Please install VSCodeVim to use this extension.'
			);
			return false;
		}

		if (!vimExtension.isActive) {
			log('Activating VSCodeVim...');
			await vimExtension.activate();
		}

		log('VSCodeVim is active');
		return true;
	} catch (error) {
		log('ERROR: Failed to check VSCodeVim: ' + error);
		vscode.window.showErrorMessage(
			`Vim Airline: Error checking VSCodeVim: ${error}`
		);
		return false;
	}
}

/**
 * Start the extension
 */
async function start(context: vscode.ExtensionContext): Promise<void> {
	const isVimAvailable = await initializeVimExtension();

	if (!isVimAvailable) {
		return;
	}

	try {
		// Initialize services with polling mode tracker
		const config = getConfig();
		log('Config loaded: ' + JSON.stringify(config));
		modeTracker = new PollingModeTracker();
		decorationService = new DecorationService(config);

		// Listen to mode changes
		modeTracker.on('modeChanged', (mode: Mode) => {
			const enabled = vscode.workspace.getConfiguration('vim-airline').get('enabled', true);
			log('Mode changed to: ' + Mode[mode] + ', Enabled: ' + enabled);
			if (decorationService && enabled) {
				decorationService.updateMode(mode);
				log('Decoration updated for mode: ' + Mode[mode]);
			}
		});

		// Listen to configuration changes
		const configDisposable = vscode.workspace.onDidChangeConfiguration((e) => {
			if (e.affectsConfiguration('vim-airline')) {
				const newConfig = getConfig();
				if (decorationService) {
					decorationService.updateConfig(newConfig);
				}
			}
		});

		// Start tracking
		modeTracker.start();

		// Register disposables
		context.subscriptions.push({
			dispose: () => {
				if (modeTracker) {
					modeTracker.dispose();
				}
				if (decorationService) {
					decorationService.dispose();
				}
			},
		});
		context.subscriptions.push(configDisposable);

		log('Extension activated successfully');
	} catch (error) {
		log('ERROR: Failed to start extension: ' + error);
		vscode.window.showErrorMessage(
			`Vim Airline: Failed to start extension: ${error}`
		);
	}
}

/**
 * This method is called when your extension is activated
 */
export function activate(context: vscode.ExtensionContext) {
	log('Activating Vim Airline...');
	start(context);
}

/**
 * This method is called when your extension is deactivated
 */
export function deactivate() {
	if (modeTracker) {
		modeTracker.dispose();
	}
	if (decorationService) {
		decorationService.dispose();
	}
}
