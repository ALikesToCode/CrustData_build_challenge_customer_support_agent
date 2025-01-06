# API Reference

This document provides detailed information about the CrustData API endpoints, request/response formats, and examples.

## Authentication

All API requests must include your API key in the `X-API-Key` header:

```bash
curl -H "X-API-Key: your-api-key" https://api.crustdata.com/v1/data
```

## Base URL

All API requests should be made to:

```
https://api.crustdata.com/v1
```

## Endpoints

### Data Retrieval

#### GET /api/data

Retrieve data based on specified criteria.

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| query | string | Search query string |
| limit | number | Maximum number of results (default: 10) |
| offset | number | Number of results to skip (default: 0) |
| sort | string | Sort field (default: 'relevance') |

**Example Request:**

```bash
curl -H "X-API-Key: your-api-key" \
     "https://api.crustdata.com/v1/data?query=example&limit=5"
```

**Example Response:**

```json
{
  "results": [
    {
      "id": "123",
      "title": "Example Data",
      "content": "This is example content",
      "timestamp": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 1,
  "limit": 5,
  "offset": 0
}
```

### Analytics

#### GET /api/analytics

Get analytics and insights for your data.

**Parameters:**

| Name | Type | Description |
|------|------|-------------|
| start_date | string | Start date (ISO 8601) |
| end_date | string | End date (ISO 8601) |
| metrics | string[] | List of metrics to retrieve |

**Example Request:**

```bash
curl -H "X-API-Key: your-api-key" \
     "https://api.crustdata.com/v1/analytics?start_date=2024-01-01&end_date=2024-01-31"
```

**Example Response:**

```json
{
  "metrics": {
    "total_requests": 1000,
    "average_response_time": 150,
    "success_rate": 99.9
  },
  "period": {
    "start": "2024-01-01T00:00:00Z",
    "end": "2024-01-31T23:59:59Z"
  }
}
```

## Rate Limits

| Plan | Requests per Day | Burst Limit |
|------|-----------------|-------------|
| Free | 1,000 | 10/second |
| Pro | 10,000 | 50/second |
| Enterprise | Custom | Custom |

When you exceed your rate limit, you'll receive a `429 Too Many Requests` response.

## Error Handling

The API uses standard HTTP status codes and returns error details in the response body:

```json
{
  "error": {
    "code": "rate_limit_exceeded",
    "message": "You have exceeded your rate limit",
    "details": {
      "reset_at": "2024-01-01T01:00:00Z"
    }
  }
}
```

Common error codes:

- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error 