"""HTTP client for web scraping operations."""

import asyncio
from dataclasses import dataclass
from typing import Any

import httpx


@dataclass
class HTTPRequest:
    """HTTP request configuration."""

    url: str
    method: str = "GET"
    headers: dict[str, str] | None = None
    params: dict[str, Any] | None = None
    timeout: float = 30.0
    follow_redirects: bool = True


@dataclass
class HTTPResponse:
    """HTTP response data."""

    status_code: int
    headers: dict[str, str]
    content: bytes
    text: str
    url: str


class HTTPClient:
    """Async HTTP client for web scraping."""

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

    async def request(self, req: HTTPRequest) -> HTTPResponse:
        """Execute an HTTP request with retry logic."""
        if not self._client:
            raise RuntimeError("HTTPClient must be used as async context manager")

        last_error: Exception | None = None

        for attempt in range(self.max_retries):
            try:
                response = await self._client.request(
                    method=req.method,
                    url=req.url,
                    headers=req.headers,
                    params=req.params,
                    timeout=req.timeout,
                )

                return HTTPResponse(
                    status_code=response.status_code,
                    headers=dict(response.headers),
                    content=response.content,
                    text=response.text,
                    url=str(response.url),
                )
            except (httpx.TimeoutException, httpx.NetworkError) as e:
                last_error = e
                if attempt < self.max_retries - 1:
                    await asyncio.sleep(self.delay * (attempt + 1))

        raise RuntimeError(f"Request failed after {self.max_retries} attempts: {last_error}")

    async def get(self, url: str, **kwargs: Any) -> HTTPResponse:
        """Execute a GET request."""
        return await self.request(HTTPRequest(url=url, **kwargs))