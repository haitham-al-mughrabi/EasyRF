# Text Fixed Attribute
UNIQUE_ELEMENT_BY_ITS_TEXT = lambda element_tag, element_text: f"""
//{element_tag}[text()='{element_text}']
"""
UNIQUE_ELEMENT_BY_ITS_CONTAINED_TEXT = lambda element_tag, element_sub_text: f"""
//{element_tag}[contains(text(),'{element_sub_text}')]
"""
INDEXED_ELEMENT_BY_ITS_TEXT = lambda element_tag, element_text, element_index: f"""
//{element_tag}[text()='{element_text}'][{element_index}]
"""
INDEXED_ELEMENT_BY_ITS_CONTAINED_TEXT = lambda element_tag, element_sub_text, element_index: f"""
//{element_tag}[contains(text(),'{element_sub_text}')][{element_index}]
"""
INDEXED_ELEMENT_GROUP_BY_ITS_CONTAINED_TEXT = lambda element_tag, element_sub_text, element_index: f"""
(//{element_tag}[contains(text(),'{element_sub_text}')])[{element_index}]
"""

# Dynamic Attribute
UNIQUE_ELEMENT_BY_ITS_ATTRIBUTE = lambda element_tag, element_attribute, attribute_value: f"""
//{element_tag}[{element_attribute}='{attribute_value}']
"""
UNIQUE_ELEMENT_BY_ITS_CONTAINED_ATTRIBUTE = lambda element_tag, element_attribute, attribute_sub_value: f"""
//{element_tag}[contains({element_attribute},'{attribute_sub_value}')]
"""
INDEXED_ELEMENT_BY_ITS_ATTRIBUTE = lambda element_tag, element_attribute, attribute_value, element_index: f"""
//{element_tag}[{element_attribute}='{attribute_value}'][{element_index}]
"""
INDEXED_ELEMENT_BY_ITS_CONTAINED_ATTRIBUTE = lambda element_tag, element_attribute, attribute_sub_value, element_index: \
    f"""{element_tag}[contains({element_attribute},'{attribute_sub_value}')][{element_index}]"""
INDEXED_ELEMENT_GROUP_BY_ITS_CONTAINED_ATTRIBUTE = lambda element_tag, element_attribute, attribute_sub_value, \
                                                          element_index: f"""
(//{element_tag}[contains({element_attribute},'{attribute_sub_value}')])[{element_index}]
"""
