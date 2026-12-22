"""Selenium tests. Run with: pytest selenium -v

APP_URL   address of the running app (default http://localhost:8080)
HEADLESS  set to 0 to watch the browser
"""
import json
import os
import time
import urllib.request

import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

APP_URL = os.getenv("APP_URL", "http://localhost:8080").rstrip("/")


@pytest.fixture
def driver():
    options = webdriver.ChromeOptions()
    if os.getenv("HEADLESS", "1") == "1":
        options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    options.add_argument("--window-size=1200,900")
    if os.getenv("CHROME_BINARY"):
        options.binary_location = os.environ["CHROME_BINARY"]
    browser = webdriver.Chrome(options=options)
    browser.get(APP_URL)
    yield browser
    browser.quit()


def wait(driver):
    return WebDriverWait(driver, 10)


def row_xpath(title):
    return f"//ul[@id='task-list']/li[.//span[text()='{title}']]"


def add_task(driver, title):
    driver.find_element(By.ID, "task-input").send_keys(title)
    driver.find_element(By.ID, "add-button").click()
    return wait(driver).until(EC.visibility_of_element_located((By.XPATH, row_xpath(title))))


def delete_task(driver, title):
    driver.find_element(By.XPATH, row_xpath(title) + "//button").click()
    wait(driver).until(EC.invisibility_of_element_located((By.XPATH, row_xpath(title))))


def test_homepage_loads(driver):
    assert driver.title == "Student Task Manager"
    heading = wait(driver).until(EC.visibility_of_element_located((By.TAG_NAME, "h1")))
    assert heading.text == "Student Task Manager"


def test_frontend_reaches_backend_and_database(driver):
    wait(driver).until(EC.text_to_be_present_in_element((By.ID, "status"), "Database: connected"))
    with urllib.request.urlopen(f"{APP_URL}/api/health", timeout=10) as response:
        assert response.status == 200
        assert json.load(response)["database"] == "connected"


def test_empty_form_shows_error(driver):
    driver.find_element(By.ID, "add-button").click()
    error = wait(driver).until(EC.visibility_of_element_located((By.ID, "error")))
    assert error.text == "Please enter a task title"


def test_add_complete_and_delete_task(driver):
    title = f"Selenium task {int(time.time())}"
    add_task(driver, title)

    driver.find_element(By.XPATH, row_xpath(title) + "//input").click()
    wait(driver).until(EC.presence_of_element_located((By.XPATH, row_xpath(title) + "[@class='done']")))

    delete_task(driver, title)
    assert not driver.find_elements(By.XPATH, row_xpath(title))
