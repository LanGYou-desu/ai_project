import type { RequestListener } from 'node:http'
export function createStaticHandler(dist: string): RequestListener
