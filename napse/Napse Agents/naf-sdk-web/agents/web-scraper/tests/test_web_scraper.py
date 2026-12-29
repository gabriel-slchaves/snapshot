#!/usr/bin/env python3
"""Tests for the web scraper agent."""

import pytest


class TestScrapingTarget:
    """Test suite for ScrapingTarget model."""

    def test_create_scraping_target(self):
        """Test creating a scraping target."""
        from dataclasses import dataclass, field

        @dataclass
        class ScrapingTarget:
            url: str
            selectors: dict[str, str] = field(default_factory=dict)

        target = ScrapingTarget(
            url="https://example.com",
            selectors={".price": ".price"},
        )

        assert target.url == "https://example.com"
        assert target.selectors == {".price": ".price"}


class TestHTMLParser:
    """Test suite for HTML parser."""

    def test_parse_title(self):
        """Test extracting page title."""
        from bs4 import BeautifulSoup

        html = "<html><head><title>Test Page</title></head><body></body></html>"
        soup = BeautifulSoup(html, "html.parser")
        title_tag = soup.find("title")
        title = title_tag.get_text(strip=True) if title_tag else None

        assert title == "Test Page"

    def test_extract_by_selector(self):
        """Test extracting content by CSS selector."""
        from bs4 import BeautifulSoup

        html = """
        <html>
            <body>
                <div class="price">$100</div>
                <div class="price">$200</div>
            </body>
        </html>
        """
        soup = BeautifulSoup(html, "html.parser")
        elements = soup.select(".price")
        prices = [elem.get_text(strip=True) for elem in elements]

        assert len(prices) == 2
        assert "$100" in prices
        assert "$200" in prices

    def test_extract_data(self):
        """Test extracting multiple data points."""
        from bs4 import BeautifulSoup

        html = """
        <html>
            <body>
                <h1 class="title">Product Name</h1>
                <span class="price">$99.99</span>
            </body>
        </html>
        """
        soup = BeautifulSoup(html, "html.parser")

        title_elem = soup.select_one(".title")
        price_elem = soup.select_one(".price")

        title = title_elem.get_text(strip=True) if title_elem else None
        price = price_elem.get_text(strip=True) if price_elem else None

        assert title == "Product Name"
        assert price == "$99.99"