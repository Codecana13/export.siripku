# Content research bridge

The Next.js route calls the bridge configured by CONTENT_RESEARCH_BRIDGE_URL.

The bridge must use OpenClaw for the research workflow and Chrome browser research web search, not a paid SERP API.

## Request

POST receives:

~~~json
{
  "searchProvider": "duckduckgo_html",
  "searchMode": "web_results",
  "project": {
    "id": "uuid",
    "keyword": "primary keyword",
    "product": "product or species",
    "target_area": "country or area",
    "language": "en",
    "audience": "optional",
    "business_goal": "optional",
    "internal_experience": "verified notes only"
  }
}
~~~

The bridge should search a location and language appropriate to the project. It must mark positions as observed search positions, not Google rankings. It must not invent volume, authority, testimonials, or experience.

## Response

Return exactly five recommendations and at least one research result:

~~~json
{
  "research": [
    {
      "query": "keyword query",
      "sourceUrl": "https://example.com/page",
      "sourceTitle": "Page title",
      "observedPosition": 1,
      "pageType": "guide",
      "contentGaps": ["missing buyer concern"],
      "sourceSnapshot": {"headings": [], "notes": []}
    }
  ],
  "recommendations": [
    {
      "rank": 1,
      "topic": "recommended topic",
      "primaryKeyword": "target keyword",
      "searchIntent": "commercial investigation",
      "businessValue": "why this can support the project goal",
      "informationGap": "what existing results do not answer",
      "evidence": [
        {"sourceUrl": "https://example.com/page", "sourceTitle": "Page title", "reason": "supports the gap"}
      ]
    }
  ]
}
~~~

The Next.js route validates this response before saving it to Supabase. Invalid or incomplete output is rejected.
