"""Handler for scraping requests."""

import re
from typing import Any

from ..contracts import ScrapingTask, ScrapingResult
from ..tools import HTTPClient, HTMLParser


async def handle_scrape_request(state: dict[str, Any]) -> dict[str, Any]:
    """Handle a scraping request using the classify-and-act pattern."""
    task_text = state.get("task", "")

    # Parse URL from task text
    url_match = re.search(r"https?://[^\s]+", task_text)
    if not url_match:
        return {
            "result": ScrapingResult(
                success=False,
                url="",
                error="No valid URL found in task",
            ).model_dump(),
            "trace": ["error:no_url"],
        }

    url = url_match.group(0)

    # Create scraping target
    target = type(
        "ScrapingTarget",
        (),
        {
            "url": url,
            "selectors": {},
            "headers": None,
            "wait_for": None,
        }
    )()

    # Execute scraping
    result = await _execute_scraping(target)

    return {
        "result": result.model_dump(),
        "trace": [f"scraped:{url}"],
    }


async def _execute_scraping(target: Any) -> ScrapingResult:
    """Execute the actual scraping operation."""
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

            # Parse HTML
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