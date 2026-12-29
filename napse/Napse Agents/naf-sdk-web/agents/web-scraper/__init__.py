"""Web Scraper Agent package."""

__version__ = "0.1.0"

from .agent import (
    HTMLParser,
    HTTPClient,
    ScrapingResult,
    ScrapingTarget,
    ScrapingTask,
    classify_scraping_task,
    create_scraping_workflow,
    handle_scrape_request,
)

__all__ = [
    "ScrapingTask",
    "ScrapingResult",
    "ScrapingTarget",
    "HTTPClient",
    "HTMLParser",
    "classify_scraping_task",
    "handle_scrape_request",
    "create_scraping_workflow",
]