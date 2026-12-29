# Web Scraper Agent

## Quick Start

```python
from web_scraper import ScrapingTask, ScrapingTarget, ScrapingResult

# Define a scraping target
target = ScrapingTarget(
    url="https://example.com/products",
    selectors={
        "title": "h1.product-title",
        "price": ".price",
        "description": ".description",
    },
)

# Create a task
task = ScrapingTask(
    task="Scrape product information from example.com",
    target=target,
    max_pages=3,
)
```

## Usage with NAF SDK Workflow

```python
import asyncio
from web_scraper.agent import create_scraping_workflow

async def main():
    workflow = create_scraping_workflow()
    
    result = await workflow.ainvoke({
        "task": "Scrape https://example.com for product prices"
    })
    
    print(result)

asyncio.run(main())
```

## API Reference

### ScrapingTarget
- `url`: URL to scrape
- `selectors`: CSS selectors for data extraction
- `headers`: Optional custom HTTP headers
- `wait_for`: Optional selector to wait for

### ScrapingResult
- `success`: Whether scraping succeeded
- `url`: Scraped URL
- `title`: Page title
- `content`: Extracted text content
- `data`: Structured data by selector names
- `error`: Error message if failed
- `status_code`: HTTP status code

## Status

🚧 Em desenvolvimento - Fase 1 (F0)