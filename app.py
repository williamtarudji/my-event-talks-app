import os
import requests
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_entry_content(content_html):
    soup = BeautifulSoup(content_html, 'html.parser')
    updates = []
    
    # Find all h3 tags
    h3_tags = soup.find_all('h3')
    if not h3_tags:
        # If there are no h3 tags, treat the whole content as one update
        text_content = soup.get_text().strip()
        # Clean up double newlines/spaces
        text_content = " ".join(text_content.split())
        updates.append({
            'category': 'General',
            'html_content': str(soup),
            'text_content': text_content
        })
        return updates
        
    for i, h3 in enumerate(h3_tags):
        category = h3.get_text().strip()
        # Find all sibling elements until the next h3 tag
        sibling_html = []
        sibling_text = []
        curr = h3.next_sibling
        while curr and curr.name != 'h3':
            if curr.name:
                sibling_html.append(str(curr))
                sibling_text.append(curr.get_text())
            elif isinstance(curr, str) and curr.strip():
                sibling_html.append(curr)
                sibling_text.append(curr)
            curr = curr.next_sibling
            
        description = "".join(sibling_html).strip()
        # Clean up white space in text_content
        text_content = " ".join(" ".join(sibling_text).split()).strip()
        
        updates.append({
            'category': category,
            'html_content': description,
            'text_content': text_content
        })
    return updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def get_notes():
    try:
        # Fetching with a solid timeout
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        xml_data = response.text
    except Exception as e:
        return jsonify({'error': f"Failed to fetch release notes: {str(e)}"}), 500

    try:
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        # Parse XML
        root = ET.fromstring(xml_data.encode('utf-8'))
        
        entries = []
        for idx, entry in enumerate(root.findall('atom:entry', ns)):
            title = entry.find('atom:title', ns)
            title_text = title.text.strip() if title is not None else 'Unknown Date'
            
            updated = entry.find('atom:updated', ns)
            updated_text = updated.text.strip() if updated is not None else ''
            
            link_el = entry.find('atom:link[@rel="alternate"]', ns)
            link = link_el.attrib.get('href', '') if link_el is not None else ''
            
            content_el = entry.find('atom:content', ns)
            content_html = content_el.text if content_el is not None else ''
            
            parsed_updates = parse_entry_content(content_html)
            
            # Attach metadata to each individual update item
            for u_idx, update in enumerate(parsed_updates):
                update['id'] = f"update_{idx}_{u_idx}"
                update['date'] = title_text
                update['link'] = link
            
            entries.append({
                'id': f"entry_{idx}",
                'date': title_text,
                'updated': updated_text,
                'link': link,
                'updates': parsed_updates
            })
            
        return jsonify({'entries': entries})
    except Exception as e:
        return jsonify({'error': f"Failed to parse release notes: {str(e)}"}), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8080))
    app.run(host='0.0.0.0', port=port, debug=True)
