

Here's the content properly formatted in Markdown:

```markdown
# Crustdata Dataset API Detailed Examples

## Crustdata Discovery And Enrichment API

[![](https://beestat.io/img/notion/api.svg?table=block&id=c66d5236-e8ea-40df-8af1-14f6d447ab48&spaceId=7e107e8b-8d78-4070-ade3-738aaa4dc2de&userId=&cache=v2)](https://crustdata.notion.site/Company-Dataset-API-c66d5236e8ea40df8af114f6d447ab48?pvs=24#a6c3072d9dd2423bb5dda4a37e2666a6)

---

### Dataset API Endpoints

#### 1. Job Listings

Crustdata’s `company_id` is the unique identifier of a company in our database. It is numeric and immutable.

**Request Example:** Retrieve job listings last updated on February 1, 2024, for companies with `company_id` equal to any of the following:

`[680992, 673947, 631280, 636304, 631811]`

- **Real-time Fetch (`sync_from_source`):**
  - Fetches up to 100 jobs in real-time.
  - Use `background_task` if fetching all jobs is required.
  - Works for one company per request.

- **Background Task (`background_task`):**
  - Updates job listings for up to 10 companies at a time.
  - Returns a task ID to check status or results via `task/result/<task_id>`.

**Note:** 
- Use the `offset` field in the payload to retrieve all job listings iteratively.
- Do not exceed a limit of 100 per request.

#### 2. Funding Milestones

Retrieve time-series data of funding milestones for companies with `company_id` in `[637158, 674265, 674657]`.

---

#### 3. Decision Makers/People Info

Retrieve details for decision-makers or people profiles for a specific `company_id` or LinkedIn identifiers.

- **Options:**
  - All decision-makers for a given `company_id`.
  - Decision-makers filtered by titles.
  - People profiles via LinkedIn’s `flagship_url` or `linkedin_urn`.

---

#### 4. LinkedIn Employee Headcount and Follower Count

Retrieve weekly/monthly time-series data of LinkedIn employee headcount and follower count.

- Provide `company_id`, `linkedin_id`, or `company_website_domain`.
- Example: Retrieve data for companies with `company_id` in `[680992, 673947, 631280, 636304, 631811]`.

---

#### 5. Employee Headcount By Function

Retrieve headcount data by function for a specific company.

- Provide a list of `company_id` or `company_website_domain`.

---

#### 6. Glassdoor Profile Metrics

Retrieve Glassdoor metrics such as:
- Company rating.
- Number of reviews.
- Business outlook.
- CEO approval rating.

Provide `company_id` or `company_website_domain`.

---

#### 7. G2 Profile Metrics

Retrieve company product ratings and review counts on G2.

**Example Request:**

```bash
curl --request POST \
  --url http://api.crustdata.com/data_lab/g2_profile_metrics/Table/ \
  --header 'Authorization: Token $token' \
  --header 'Content-Type: application/json' \
  --data '{
    "tickers": [],
    "dataset": { "name": "g2_profile_metrics", "id": "g2profilemetric" },
    "filters": {
      "op": "or",
      "conditions": [
        {"column": "company_website_domain", "type": "=", "value": "microstrategy.com"},
        {"column": "company_website_domain", "type": "=", "value": "lacework.com"},
        {"column": "company_website_domain", "type": "=", "value": "jumpcloud.com"}
      ]
    },
    "offset": 0,
    "count": 100
  }'
```

---

#### 8. Web Traffic

Retrieve historical web traffic data for a company.

- Provide the domain in the payload:

```json
[{ "column": "company_website", "type": "(.)", "value": "$domain" }]
```

- If no data is available, it will be auto-enriched within 24 hours.

---

#### 9. Investor Portfolio

Retrieve portfolio details for a specified investor.

- Use the investor’s `uuid` or `name` as an identifier.

---

**For More Information:**
[Crustdata Discovery and Enrichment API](https://crustdata.notion.site/Crustdata-Discovery-And-Enrichment-API-c66d5236e8ea40df8af114f6d447ab48?pvs=4#28de6e16940c4615b5872020a345766a)
```

