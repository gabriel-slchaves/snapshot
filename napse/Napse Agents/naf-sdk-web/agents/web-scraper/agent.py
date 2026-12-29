#!/usr/bin/env python3
"""
Web Scraper Agent using NAF SDK patterns.

This agent demonstrates the CLASSIFY_AND_ACT pattern from NAF SDK
for web scraping tasks.

NAF SDK Pattern Reference:
- Uses LangGraph-style workflow patterns (CLASSIFY_AND_ACT)
- Follows NAF SDK contracts for input/output
- Uses Kernel Services (HTTP, HTML parsing) as tools
"""

import asyncio
import re
from dataclasses import dataclass, field
from typing import Any

from bs4 import BeautifulSoup

# Import httpx for async HTTP requests
import httpx


# ============================================================================
# Contracts (simplified - using dataclasses for F0)
# ============================================================================

@dataclass
class ScrapingTarget:
    """Target URL and extraction rules for scraping."""
    url: str
    selectors: dict[str, str] = field(default_factory=dict)
    headers: dict[str, str] | None = None
    wait_for: str | None = None


@dataclass
class ScrapingResult:
    """Result of a scraping operation."""
    success: bool
    url: str
    title: str | None = None
    content: str | None = None
    data: dict[str, list[str]] | None = None
    error: str | None = None
    status_code: int | None = None
    page_title: str | None = None


@dataclass
class ScrapingTask:
    """Task definition for the web scraper agent."""
    task: str
    target: ScrapingTarget | None = None
    max_pages: int = 1
    delay: float = 1.0


# ============================================================================
# Tools (HTTP Client and HTML Parser)
# ============================================================================

class HTTPClient:
    """Async HTTP client for web scraping.

    This is a Kernel Service tool - provides HTTP functionality
    to the agent runtime.
    """

    def __init__(
        self,
        timeout: float = 30.0,
        max_retries: int = 3,
        delay: float = 1.0,
    ):
        self.timeout = timeout
        self.max_retries = max_retries
        self.delay = delay
        self._client: httpx.AsyncClient | None = None

    async def __aenter__(self) -> "HTTPClient":
        self._client = httpx.AsyncClient(
            timeout=httpx.Timeout(self.timeout),
            follow_redirects=True,
            headers={"User-Agent": "NAF-WebScraper/1.0"},
        )
        return self

    async def __aexit__(self, *args: Any) -> None:
        if self._client:
            await self._client.aclose()

    async def get(self, url: str) -> httpx.Response:
        """Execute a GET request with retry logic."""
        if not self._client:
            raise RuntimeError("HTTPClient must be used as async context manager")

        last_error: Exception | None = None

        for attempt in range(self.max_retries):
            try:
                response = await self._client.get(url, timeout=self.timeout)
                return response
            except (httpx.TimeoutException, httpx.NetworkError) as e:
                last_error = e
                if attempt < self.max_retries - 1:
                    await asyncio.sleep(self.delay * (attempt + 1))

        raise RuntimeError(f"Request failed after {self.max_retries} attempts: {last_error}")


class HTMLParser:
    """HTML parser using BeautifulSoup.

    This is a Kernel Service tool - provides HTML parsing functionality
    to the agent runtime.
    """

    def __init__(self, html: str):
        self.soup = BeautifulSoup(html, "html.parser")

    @classmethod
    def from_html(cls, html: str) -> "HTMLParser":
        """Create parser from HTML string."""
        return cls(html)

    @classmethod
    def from_response(cls, text: str) -> "HTMLParser":
        """Create parser from HTTP response text."""
        return cls(text)

    def get_title(self) -> str | None:
        """Get the page title."""
        title_tag = self.soup.find("title")
        return title_tag.get_text(strip=True) if title_tag else None

    def get_page_title(self) -> str | None:
        """Get the page title (alias for get_title)."""
        return self.get_title()

    def extract_by_selector(self, selector: str) -> list[str]:
        """Extract text content by CSS selector."""
        elements = self.soup.select(selector)
        return [elem.get_text(strip=True) for elem in elements]

    def extract_attribute(self, selector: str, attribute: str) -> list[str]:
        """Extract attribute values by CSS selector."""
        elements = self.soup.select(selector)
        return [elem.get(attribute, "") for elem in elements if elem.get(attribute)]

    def extract_data(self, selectors: dict[str, str]) -> dict[str, list[str]]:
        """Extract multiple data points using multiple selectors."""
        result: dict[str, list[str]] = {}
        for name, selector in selectors.items():
            result[name] = self.extract_by_selector(selector)
        return result

    def get_html(self) -> str:
        """Get the full HTML content."""
        return str(self.soup)

    def get_text(self) -> str:
        """Get all text content without HTML tags."""
        return self.soup.get_text(separator="\n", strip=True)


# ============================================================================
# Handlers (following NAF SDK patterns)
# ============================================================================

async def handle_scrape_request(state: dict[str, Any]) -> dict[str, Any]:
    """Handle a scraping request using the classify-and-act pattern.

    This handler follows the NAF SDK pattern:
    - Receives state from Classifier node
    - Uses Kernel Service tools (HTTPClient, HTMLParser)
    - Returns result to Coordinator
    """
    task_text = state.get("task", "")

    # Parse URL from task text
    url_match = re.search(r"https?://[^\s]+", task_text)
    if not url_match:
        return {
            "result": ScrapingResult(
                success=False,
                url="",
                error="No valid URL found in task",
            ).__dict__,
            "trace": ["error:no_url"],
        }

    url = url_match.group(0)

    # Create scraping target
    target = ScrapingTarget(
        url=url,
        selectors={},
    )

    # Execute scraping
    result = await _execute_scraping(target)

    return {
        "result": result.__dict__,
        "trace": [f"scraped:{url}"],
    }


async def _execute_scraping(target: ScrapingTarget) -> ScrapingResult:
    """Execute the actual scraping operation.

    Uses Kernel Service tools:
    - HTTPClient for making requests
    - HTMLParser for extracting data
    """
    try:
        async with HTTPClient(timeout=30.0, max_retries=3) as client:
            response = await client.get(target.url)

            if response.status_code != 200:
                return ScrapingResult(
                    success=False,
                    url=target.url,
                    error=f"HTTP {response.status_code}",
                    status_code=response.status_code,
                )

            # Parse HTML using Kernel Service tool
            parser = HTMLParser.from_html(response.text)
            title = parser.get_title()

            # Extract data using selectors if provided
            data = None
            if target.selectors:
                data = parser.extract_data(target.selectors)

            return ScrapingResult(
                success=True,
                url=target.url,
                title=title,
                page_title=title,
                content=parser.get_text()[:1000] if parser.get_text() else None,
                data=data,
                status_code=response.status_code,
            )

    except Exception as e:
        return ScrapingResult(
            success=False,
            url=target.url,
            error=str(e),
        )


# ============================================================================
# Classifier (following NAF SDK patterns)
# ============================================================================

def classify_scraping_task(task: str) -> str:
    """Classify the scraping task type.

    This follows the NAF SDK Classifier pattern:
    - Analyzes task description
    - Routes to appropriate handler
    """
    task_lower = task.lower()

    if "price" in task_lower or "product" in task_lower:
        return "product_scraping"
    elif "news" in task_lower or "article" in task_lower:
        return "news_scraping"
    elif "job" in task_lower or "vacancy" in task_lower:
        return "job_scraping"
    else:
        return "general_scraping"


# ============================================================================
# Workflow (CLASSIFY_AND_ACT pattern from NAF SDK)
# ============================================================================

def create_scraping_workflow() -> dict[str, Any]:
    """Create the classify-and-act workflow for web scraping.

    This follows the CLASSIFY_AND_ACT pattern from NAF SDK runtime:
    https://hermes-agent.nousresearch.com/docs

    In the real NAF SDK, this would use LangGraph:
    from naf_sdk.runtime import create_classify_and_act_graph
    return create_classify_and_act_graph(
        classifier=classify_scraping_task,
        handlers={...},
    )
    """
    return {
        "classifier": classify_scraping_task,
        "handlers": {
            "product_scraping": handle_scrape_request,
            "news_scraping": handle_scrape_request,
            "job_scraping": handle_scrape_request,
            "general_scraping": handle_scrape_request,
        },
    }


# ============================================================================
# Main entry point
# ============================================================================

async def main():
    """Run the web scraper agent."""
    print("Web Scraper Agent - NAF SDK Pattern Demo")
    print("=" * 50)

    # Create the workflow (CLASSIFY_AND_ACT pattern)
    workflow = create_scraping_workflow()
    print(f"Workflow created with {len(workflow['handlers'])} handlers")

    # Test with a simple scraping task
    task = ScrapingTask(
        task="Scrape https://example.com for product prices",
    )

    print(f"\nTask: {task.task}")
    print(f"Classification: {workflow['classifier'](task.task)}")

    # Execute the scraping
    print("\nExecuting scraping...")
    state: dict[str, Any] = {"task": task.task}
    result = await workflow["handlers"]["general_scraping"](state)

    print(f"\nResult:")
    print(f"  Success: {result['result']['success']}")
    print(f"  URL: {result['result']['url']}")
    print(f"  Title: {result['result']['title']}")
    if result["result"]["error"]:
        print(f"  Error: {result['result']['error']}")

    return result


if __name__ == "__main__":
    asyncio.run(main())