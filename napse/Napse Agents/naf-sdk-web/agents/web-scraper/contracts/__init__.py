"""Contracts for the web scraper agent."""

from pydantic import BaseModel, Field


class ScrapingTarget(BaseModel):
    """Target URL and extraction rules for scraping."""

    url: str = Field(..., description="URL to scrape")
    selectors: dict[str, str] = Field(
        default_factory=dict,
        description="CSS selectors or XPath expressions for data extraction"
    )
    headers: dict[str, str] | None = None
    wait_for: str | None = Field(None, description="CSS selector to wait for")


class ScrapingResult(BaseModel):
    """Result of a scraping operation."""

    success: bool
    url: str
    title: str | None = None
    content: str | None = None
    data: dict[str, list[str]] | None = None
    error: str | None = None
    status_code: int | None = None
    page_title: str | None = None


class ScrapingTask(BaseModel):
    """Task definition for the web scraper agent."""

    task: str = Field(..., description="The scraping task description")
    target: ScrapingTarget | None = None
    max_pages: int = Field(default=1, ge=1, le=10, description="Maximum pages to scrape")
    delay: float = Field(default=1.0, ge=0.0, description="Delay between requests in seconds")