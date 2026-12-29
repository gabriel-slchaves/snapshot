"""HTML parser for web scraping operations."""

from typing import Any

from bs4 import BeautifulSoup


class HTMLParser:
    """HTML parser using BeautifulSoup."""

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

    def find_element(self, selector: str) -> Any | None:
        """Find a single element by CSS selector."""
        return self.soup.select_one(selector)

    def find_all_elements(self, selector: str) -> list[Any]:
        """Find all elements by CSS selector."""
        return self.soup.select(selector)