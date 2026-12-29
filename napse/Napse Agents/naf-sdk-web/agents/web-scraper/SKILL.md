# Web Scraper Agent

## Overview

The Web Scraper Agent is a specialized agent built using the NAF SDK that can scrape websites and extract structured data. It uses the `CLASSIFY_AND_ACT` pattern to route scraping requests to appropriate handlers.

## Installation

The agent depends on:
- `httpx` for HTTP requests
- `beautifulsoup4` for HTML parsing
- `naf-sdk` (internal)

## Architecture

The agent follows the NAF SDK patterns:

1. **Classification**: Routes requests based on task type (product, news, job, general)
2. **Execution**: Uses HTTPClient for requests with retry logic
3. **Parsing**: Uses HTMLParser with BeautifulSoup
4. **Result**: Returns structured ScrapingResult with extracted data

## Quick Example

```python
import asyncio
from web_scraper.agent import create_scraping_workflow

async def scrape_example():
    workflow = create_scraping_workflow()
    
    result = await workflow.ainvoke({
        "task": "Scrape https://example.com for product prices"
    })
    
    return result

result = asyncio.run(scrape_example())
```

## Components

### Tools

- **HTTPClient**: Async HTTP client with timeout and retry support
- **HTMLParser**: HTML parser using BeautifulSoup

### Contracts

- **ScrapingTarget**: URL and extraction configuration
- **ScrapingResult**: Result of scraping operation
- **ScrapingTask**: Task definition with parameters

## Status

🚧 Fase 1 (F0) - Em desenvolvimento

## Next Steps

- [ ] Add support for JavaScript-rendered content (Playwright/Selenium)
- [ ] Implement pagination handling
- [ ] Add rate limiting and politeness controls
- [ ] Integrate with NAF Memory for data persistence
- [ ] Add authentication support (cookies, sessions)