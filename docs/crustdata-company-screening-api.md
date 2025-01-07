# Crustdata Company Screening API

## Overview of API

### Head to Crustdata Discovery and Enrichment API

---

## Examples

### 1. Companies with Given List of `crustdata_company_id`

Crustdata’s `company_id` is a unique identifier for a company in the database. It is numeric and immutable.

- **Request Example**: Retrieve information for companies with `company_id` equal to any of `[680992, 673947, 631280, 636304, 631811]`.
- The response fields/columns depend on the `metric_name` provided.

**Notes:**
1. **Required Parameters:**
   - `$auth_token`: Your Crustdata API Key/Auth Token. Contact `abhilash@crustdata.com` if unavailable.
   - `$metric_name`: Examples include:
     - `linkedin_headcount_and_glassdoor_ceo_approval_and_g2`
2. **Pagination**: Use the `offset` field to iterate through results.
3. **Limit**: Keep `count` ≤ 100 to avoid truncation.

---

### 2. Companies with Given Website Domains (Exact Match)

- **Request Example**: Retrieve metrics for companies whose `company_website_domain` exactly matches any of `["ketsquantum.com", "kasada.io", "nisos.com", "onamesecurity.com", "medigate.io"]`.

---

### 3. Companies Crustdata Started Tracking After a Certain Date

- **Request Example**: Retrieve companies tracked after `2023-05-01`.
- **Filters**: Add a condition on the `created_at` column in `YYYY-MM-DD` format.

---

### 4. Companies with Website Domains (Case-Insensitive Contains Match)

- **Request Example**: Retrieve metrics for companies whose `company_website_domain` contains the string `"kasada.io"` (case-insensitive).

---

### 5. Companies with 31-50% of Employees Skilled in "Quality Assurance"

- **Request Example**: Retrieve metrics for companies where `linkedin_employee_skills_31_to_50_pct` matches `"quality assurance"`.

---

### 6. Companies Meeting Specific Criteria

#### Example Criteria #1
Companies with:
1. Majority headcount in the US.
2. Total headcount > 50.
3. Total funds raised > $5M.

#### Example Criteria #2
Companies with:
1. `Crunchbase categories`: Artificial Intelligence or Machine Learning.
2. `LinkedIn industries`: Software Development or Research Services.

#### Example Criteria #3
Custom criteria using:
- **Columns**: Refer to the Crustdata Data Dictionary.
- **Filters Schema**: Refer to the API's Request Body Overview.

---

### 7. Companies with a Given List of `linkedin_id`

- **Request Example**: Retrieve companies with `linkedin_id` equal to any of `["6452409", "7597308", "3991822", "76987811"]`.

**Notes:**
1. **Required Parameters:**
   - `$auth_token`: Your Crustdata API Key/Auth Token.
2. **Pagination**: Use the `offset` field to iterate through results.
3. **Limit**: Keep `count` ≤ 100 to avoid truncation.

---

## Appendix

### List of Possible Values for Fields

#### Crunchbase Categories (Examples):
- Artificial Intelligence
- E-Commerce Platforms
- Food Delivery
- Health Care
- Machine Learning
- Education
- SaaS
- FinTech
- Big Data
- Cloud Computing
- Cyber Security

#### Detailed Category Breakdown:
1. **E-Commerce and Retail**
   - E-Commerce Platforms, Retail, Shopping, etc.

2. **Food and Beverage**
   - Food Delivery, Snack Food, Wine and Spirits, etc.

3. **Education**
   - E-Learning, EdTech, Higher Education, etc.

4. **Technology and Software**
   - SaaS, AI, Blockchain, Machine Learning, etc.

5. **Finance and Insurance**
   - FinTech, Banking, Lending, Venture Capital, etc.

6. **Health and Wellness**
   - Health Diagnostics, Pharmaceuticals, Mental Health, etc.

7. **Media and Entertainment**
   - Digital Media, Video Streaming, Music, Gaming, etc.

8. **Transportation and Logistics**
   - Supply Chain Management, Delivery Services, Automotive, etc.

9. **Real Estate and Construction**
   - Real Estate, Building Maintenance, Construction, etc.

10. **Energy and Environment**
    - Renewable Energy, Water Purification, Sustainability, etc.

11. **Consumer Goods and Services**
    - Consumer Electronics, Home Appliances, Fashion, etc.

12. **Professional Services and Consulting**
    - Consulting, Recruiting, Market Research, etc.

13. **Manufacturing and Industry**
    - Industrial Design, Textiles, Mechanical Engineering, etc.

14. **Communications and Social Media**
    - Telecommunications, Messaging, Social Media, etc.

15. **Travel and Hospitality**
    - Travel, Hotels, Tourism, Vacation Rentals, etc.
