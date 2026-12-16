import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'
import {
  calculateMovieSummary,
  HttpError,
  parseSummaryBody,
} from './summary.js'

export function createApp() {
  const app = express()
  const frontendOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

  app.use(
    cors({
      origin: frontendOrigin,
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type'],
    }),
  )

  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_request, response) => {
    response.status(200).json({ status: 'ok' })
  })

  app.post('/api/summary/:kind', (request, response) => {
    if (request.params.kind !== 'movies') {
      throw new HttpError(404, 'NOT_FOUND', 'Вид сводки не найден')
    }

    const items = parseSummaryBody(request.body)
    const data = calculateMovieSummary(items)
    response.status(200).json({ data })
  })

  app.use((_request, response) => {
    response.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Маршрут не найден' },
    })
  })

  app.use(
    (
      error: unknown,
      _request: Request,
      response: Response,
      _next: NextFunction,
    ) => {
      if (
        error instanceof SyntaxError &&
        'status' in error &&
        error.status === 400
      ) {
        return response.status(400).json({
          error: {
            code: 'INVALID_JSON',
            message: 'Некорректный JSON в теле запроса',
          },
        })
      }

      if (error instanceof HttpError) {
        return response.status(error.status).json({
          error: { code: error.code, message: error.message },
        })
      }

      console.error(error)
      return response.status(500).json({
        error: { code: 'INTERNAL_ERROR', message: 'Ошибка сервера' },
      })
    },
  )

  return app
}
