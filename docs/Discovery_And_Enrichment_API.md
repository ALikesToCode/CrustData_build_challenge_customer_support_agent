![Page icon](https://beestat.io/img/notion/api.svg)

# Crustdata Discovery And Enrichment API

---

## Table of Contents

- [Introduction](#introduction)
- [Getting Started](#getting-started)
  - [Obtaining Authorization Token](#obtaining-authorization-token)
- [Data Dictionary](#data-dictionary)
- [Company Endpoints](#company-endpoints)
  - [Enrichment: Company Data API](#enrichment-company-data-api)
  - [Company Discovery: Screening API](#company-discovery-screening-api)
  - [Company Identification API](#company-identification-api)
  - [Company Dataset API](#company-dataset-api)
  - [Search: LinkedIn Company Search API (real-time)](#search-linkedin-company-search-api-real-time)
  - [LinkedIn Posts by Company API (real-time)](#linkedin-posts-by-company-api-real-time)
  - [LinkedIn Posts Keyword Search (real-time)](#linkedin-posts-keyword-search-real-time)
- [People Endpoints](#people-endpoints)
  - [Enrichment: People Profile(s) API](#enrichment-people-profiles-api)
  - [Search: LinkedIn People Search API (real-time)](#search-linkedin-people-search-api-real-time)
  - [LinkedIn Posts by Person API (real-time)](#linkedin-posts-by-person-api-real-time)
  - [LinkedIn Posts Keyword Search (real-time)](#linkedin-posts-keyword-search-real-time-1)
- [API Usage Endpoints](#api-usage-endpoints)
  - [Get Remaining Credits](#get-remaining-credits)

---

## Introduction

The Crustdata API gives you programmatic access to firmographic and growth metrics data for companies across the world from more than 16 datasets (LinkedIn headcount, Glassdoor, Instagram, G2, Web Traffic, Apple App Store reviews, Google Play Store, News among others).

This documentation describes various available API calls and schema of the response. If you have any questions, please reach out to [abhilash@crustdata.com](mailto:abhilash@crustdata.com).

---

## Getting Started

### Obtaining Authorization Token

Reach out to [abhilash@crustdata.com](mailto:abhilash@crustdata.com) to get an authorization token (API key).

---

## Data Dictionary

[Crustdata Data Dictionary](https://crustdata.notion.site/Crustdata-Data-Dictionary-c265aa415fda41cb871090cbf7275922)

---

## Company Endpoints

### Enrichment: Company Data API

**Overview:** This endpoint enriches company data by retrieving detailed information about one or multiple companies using either their domain, name, or ID.

**Required:** authentication token `auth_token` for authorization.

#### Request Parameters

- `company_domain` (string): The domain(s) of the company(ies) you want to retrieve data for. Example: `company_domain=hubspot.com,google.com`
- `company_name` (string): The name(s) of the company(ies). Example: `company_name="Acme, Inc.","Widget Co"`
- `company_linkedin_url` (string): The LinkedIn URL(s). Example: `company_linkedin_url=https://linkedin.com/company/hubspot`
- `company_id` (integer): The unique ID(s). Example: `company_id=12345,67890`
- `fields` (string): Specifies the fields to include in the response. Example: `fields=company_name,company_domain`
- `enrich_realtime` (boolean): When True, enriches companies within 10 minutes if not in Crustdata’s database.

#### Notes

- **Using the fields Parameter:** Allows specifying exactly which fields to retrieve, reducing payload size.
- **Nested Fields:** Specify nested fields up to the levels defined in the response structure.
- **Default Fields:** Top-level non-object fields are included by default.
- **User Permissions:** Access to certain fields may be restricted.

#### Examples

**Request by Company Domain**

```bash
curl 'https://api.crustdata.com/screener/company?company_domain=hubspot.com,google.com' \
  --header 'Accept: application/json, text/plain, */*' \
  --header 'Authorization: Token $token'
```

**Request by Company Name**

```bash
curl 'https://api.crustdata.com/screener/company?company_name="HubSpot","Google, Inc."' \
  --header 'Accept: application/json, text/plain, */*' \
  --header 'Authorization: Token $token'
```

**Request by Company LinkedIn URL**

```bash
curl 'https://api.crustdata.com/screener/company?company_linkedin_url=https://linkedin.com/company/hubspot,https://linkedin.com/company/clay-hq' \
  --header 'Accept: application/json, text/plain, */*' \
  --header 'Authorization: Token $token'
```

**Request by Company ID**

```bash
curl 'https://api.crustdata.com/screener/company?company_id=631480,789001' \
  --header 'Accept: application/json, text/plain, */*' \
  --header 'Authorization: Token $token'
```

**Request with Specific Fields**

```bash
curl 'https://api.crustdata.com/screener/company?company_domain=swiggy.com&fields=company_name,headcount.linkedin_headcount' \
  --header 'Authorization: Token $token' \
  --header 'Accept: application/json'
```

**Request with Realtime Enrichment**

```bash
curl --location 'https://api.crustdata.com/screener/company?company_linkedin_url=https://www.linkedin.com/company/usebramble&enrich_realtime=True' \
  --header 'Accept: application/json, text/plain, */*' \
  --header 'Authorization: Token $token'
```

---

### Company Discovery: Screening API

**Overview:** Screen and filter companies based on various growth and firmographic criteria.

**Required:** authentication token `auth_token` for authorization.

#### Examples

[Crustdata Company Screening API Detailed Examples](https://crustdata.notion.site/Crustdata-Company-Screening-API-Detailed-Examples-375908d855464d87a01efd2c7a369750)

---

### Company Identification API

**Overview:** Given a company’s name, website, or LinkedIn profile, identify the company in Crustdata’s database.

#### Request Parameters

- **Mandatory:** Any combination of name, website, or LinkedIn profile URL.

---

### Company Dataset API

**Overview:** Retrieve specific datasets related to companies, such as job listings, decision makers, news articles, etc.

#### Examples

[Crustdata Dataset API Detailed Examples](https://crustdata.notion.site/Crustdata-Dataset-API-Detailed-Examples-b83bd0f1ec09452bb0c2cac811bba88c)

---

### Search: LinkedIn Company Search API (real-time)

**Overview:** Search for company profiles using a LinkedIn Sales Navigator search URL or custom criteria.

**Required:** authentication token `auth_token` for authorization.

#### Examples

**Request with Sales Navigator URL**

```bash
curl 'https://api.crustdata.com/screener/company/search' \
  --header 'Authorization: Token $token' \
  --header 'Accept: application/json' \
  --data '{ "linkedin_sales_navigator_search_url": "https://www.linkedin.com/sales/search/companies?page=1" }'
```

**Request with Custom Filters**

```bash
curl 'https://api.crustdata.com/screener/company/search' \
  --header 'Authorization: Token $token' \
  --header 'Accept: application/json' \
  --data '{ "filters": [ { "filter_type": "CURRENT_TITLE", "type": "in", "value": ["CEO", "CTO"] } ] }'
```

---

### LinkedIn Posts by Company API (real-time)

**Overview:** Retrieves recent LinkedIn posts and related engagement metrics for a specified company.

**Required:** authentication token `auth_token` for authorization.

#### Examples

**Request**

```bash
curl 'https://api.crustdata.com/screener/company/linkedin/posts?company_linkedin_url=https://linkedin.com/company/example' \
  --header 'Authorization: Token $token' \
  --header 'Accept: application/json'
```

---

### LinkedIn Posts Keyword Search (real-time)

**Overview:** Retrieves LinkedIn posts containing specified keywords.

**Required:** authentication token `auth_token` for authorization.

#### Examples

**Request**

```bash
curl 'https://api.crustdata.com/screener/company/linkedin/posts/keyword?keyword="AI development"&page=1' \
  --header 'Authorization: Token $token' \
  --header 'Accept: application/json'
```

---

## People Endpoints

### Enrichment: People Profile(s) API

**Overview:** Enrich data for one or more individuals using LinkedIn profile URLs or business email addresses.

**Required:** authentication token `auth_token` for authorization.

#### Examples

**Request by LinkedIn Profile URL**

```bash
curl 'https://api.crustdata.com/screener/person/enrich?linkedin_profile_url=https://www.linkedin.com/in/johndoe/' \
  --header 'Authorization: Token $auth_token'
```

**Request with Real-time Enrichment**

```bash
curl 'https://api.crustdata.com/screener/person/enrich?linkedin_profile_url=https://www.linkedin.com/in/janedoe/&enrich_realtime=True' \
  --header 'Authorization: Token $auth_token'
```

---

### Search: LinkedIn People Search API (real-time)

**Overview:** Search for people profiles using a LinkedIn Sales Navigator search URL or custom criteria.

**Required:** authentication token `auth_token` for authorization.

#### Examples

**Request with Sales Navigator URL**

```bash
curl 'https://api.crustdata.com/screener/person/search' \
  --header 'Authorization: Token $auth_token' \
  --header 'Accept: application/json' \
  --data '{ "linkedin_sales_navigator_search_url": "https://www.linkedin.com/sales/search/people?page=1" }'
```

**Request with Custom Filters**

```bash
curl 'https://api.crustdata.com/screener/person/search' \
  --header 'Authorization: Token $auth_token' \
  --header 'Accept: application/json' \
  --data '{ "filters": [ { "filter_type": "CURRENT_COMPANY", "type": "in", "value": ["Google", "Microsoft"] } ] }'
```

---

### LinkedIn Posts by Person API (real-time)

**Overview:** Retrieves recent LinkedIn posts and related engagement metrics for a specified person.

**Required:** authentication token `auth_token` for authorization.

#### Examples

**Request**

```bash
curl 'https://api.crustdata.com/screener/person/linkedin/posts?person_linkedin_url=https://linkedin.com/in/example' \
  --header 'Authorization: Token $auth_token' \
  --header 'Accept: application/json'
```

---

## API Usage Endpoints

### Get Remaining Credits

**Request:** A plain GET request without any query parameters.

**Required:** authentication token `auth_token` for user identification.

#### Example

**Request**

```bash
curl 'https://api.crustdata.com/user/credits' \
  --header 'Authorization: Token $auth_token'
```

**Response:**

```json
{
  "credits": 1000000
}
```

---

