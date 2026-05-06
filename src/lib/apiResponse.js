/**
 * Standardized API Response Utility
 * 
 * Ensures all internal API routes return a consistent structure:
 * { success: boolean, data: any, message: string, error?: string }
 */
export function successResponse(data, message = "Success", status = 200) {
  return Response.json(
    {
      success: true,
      message,
      data,
    },
    { status }
  );
}

export function errorResponse(message, error = null, status = 500) {
  return Response.json(
    {
      success: false,
      message,
      error: error?.message || error,
    },
    { status }
  );
}
