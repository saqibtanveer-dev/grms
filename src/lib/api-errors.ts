import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

interface ApiError {
  message: string;
  status: number;
}

function formatUniqueTarget(target: unknown): string {
  if (!Array.isArray(target) || target.length === 0) {
    return 'A record with these details';
  }

  return target.map(String).join(', ');
}

export function getApiError(error: unknown, fallback: string, errorStatus = 400): ApiError {
  if (error instanceof ZodError) {
    return {
      message: error.issues[0]?.message ?? 'Invalid request data',
      status: 400
    };
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      return {
        message: `${formatUniqueTarget(error.meta?.target)} already exists`,
        status: 409
      };
    }

    if (error.code === 'P2025') {
      return {
        message: 'The requested record was not found',
        status: 404
      };
    }

    if (error.code === 'P2003') {
      return {
        message: 'This record is still referenced and cannot be deleted',
        status: 409
      };
    }

    if (error.code === 'P2034') {
      return {
        message: 'The data changed concurrently. Please try again',
        status: 409
      };
    }

    return {
      message: fallback,
      status: 500
    };
  }

  if (error instanceof SyntaxError) {
    return {
      message: 'Invalid JSON request body',
      status: 400
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message,
      status: errorStatus
    };
  }

  return {
    message: fallback,
    status: 500
  };
}
