chrome.action.onClicked.addListener(async tab => {
  const tabId = tab.id
  try {
    const url = new URL(tab.url)
    if (url.origin !== 'https://www.instagram.com' ||
        !/^\/(?:gregforaday\/?(?:$|(?:p|reel)\/)|(?:p|reel)\/)/.test(url.pathname)) {
      throw new Error('Open @gregforaday or one of his posts on Instagram first.')
    }
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['captions.js', 'instagram.js', 'finder.js'],
    })
    await chrome.action.setBadgeText({ tabId, text: '' })
    await chrome.action.setTitle({ tabId, title: 'Find Walled City captions' })
  } catch (error) {
    await chrome.action.setTitle({ tabId, title: error.message })
    await chrome.action.setBadgeText({ tabId, text: '!' })
  }
})
