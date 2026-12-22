import * as demo from './demo'
import * as server from './server'

/**
 * The live demo is a static page, so it swaps the FastAPI server for demo.js,
 * which answers the same calls from this browser's storage.
 */
export const IS_DEMO = import.meta.env.VITE_DEMO === 'true'

export default IS_DEMO ? demo : server
