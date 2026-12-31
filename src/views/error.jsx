import React from 'react'

import { Link } from 'react-router-dom'

const WeatherError = ({retry}) => (
  <div className="view--error">
    <h1>The fucking weather is broken.</h1>

    <footer>
      <p className="small"><a onClick={retry}>Try again.</a></p>
      <p className="small"><Link to="/">I moved.</Link></p>
    </footer>
  </div>
)

export default WeatherError
