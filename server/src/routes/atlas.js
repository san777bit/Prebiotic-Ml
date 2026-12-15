import { Router } from 'express'
import * as atlas from '../models/atlas.js'

export const atlasRouter = Router()
atlasRouter.get('/', async (req, res) => {
  const [molecules, pathways] = await Promise.all([atlas.listMolecules(), atlas.listPathways()])
  res.json({ molecules, pathways })
})
