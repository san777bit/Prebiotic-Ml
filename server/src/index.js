import { app } from './app.js'
import { config } from './config.js'
import * as runs from './models/runs.js'

await runs.failInterrupted()
app.listen(config.port, () => console.log(`API is ready on http://localhost:${config.port}`))
